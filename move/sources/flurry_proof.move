/// Flurry Proof: AI-checked bounty escrow on Sui.
///
/// A community locks a bounty in a shared `Bounty` object. A contributor
/// submits proof (evidence stored on Walrus, referenced by blob ID). An
/// off-chain AI checker scores the proof against the brief's rubric and
/// records its verdict on-chain through `CheckerCap`. The escrow releases
/// to the contributor only on a verified pass; on a fail the bounty reopens,
/// and after the deadline the creator can reclaim an unpaid bounty.
///
/// Funds safety: the reward lives inside the shared object as a
/// `Balance<SUI>`. No function lets any party withdraw it except
/// `submit_verdict` (pass -> claimant) and `refund` (creator, expired).
module flurry_proof::bounty_escrow;

use sui::balance::{Self, Balance};
use sui::clock::{Self, Clock};
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;

// === Errors ===
const EZeroReward: u64 = 0;
const EDeadlinePast: u64 = 1;
const EBountyNotOpen: u64 = 2;
const EBountyClosed: u64 = 3;
const ECreatorCannotClaim: u64 = 4;
const ENotCreator: u64 = 5;
const ENotSubmitted: u64 = 6;
const ENotExpired: u64 = 7;
const EScoreOutOfRange: u64 = 8;

// === Status codes ===
const STATUS_OPEN: u8 = 0;
const STATUS_SUBMITTED: u8 = 1;
const STATUS_PAID: u8 = 2;
const STATUS_REFUNDED: u8 = 3;

/// Minimum AI rubric score (0-100) for a pass verdict to release funds.
const PASS_THRESHOLD: u64 = 70;

/// Grace period after the deadline during which a submitted proof can
/// still receive a verdict before the creator may refund (48 hours).
const VERDICT_GRACE_MS: u64 = 172_800_000;

// === Objects ===

/// Capability held by the AI checker service. Only its holder can record
/// verdicts. It cannot move funds anywhere except to the recorded claimant
/// on a passing verdict.
public struct CheckerCap has key, store {
    id: UID,
}

/// A bounty with its reward locked in escrow. Shared so creator,
/// contributor and checker can all transact against it.
public struct Bounty has key {
    id: UID,
    creator: address,
    title: vector<u8>,
    /// Walrus blob ID of the brief + rubric JSON.
    brief_blob_id: vector<u8>,
    reward: Balance<SUI>,
    deadline_ms: u64,
    status: u8,
    claimant: Option<address>,
    /// Walrus blob ID of the submitted evidence bundle.
    evidence_blob_id: vector<u8>,
    /// Walrus blob ID of the AI verdict report.
    verdict_blob_id: vector<u8>,
    verdict_score: u64,
    attempts: u64,
}

// === Events ===

public struct BountyCreated has copy, drop {
    bounty_id: ID,
    creator: address,
    amount: u64,
    deadline_ms: u64,
}

public struct ProofSubmitted has copy, drop {
    bounty_id: ID,
    claimant: address,
    attempt: u64,
}

public struct VerdictRecorded has copy, drop {
    bounty_id: ID,
    claimant: address,
    score: u64,
    passed: bool,
}

public struct BountyPaid has copy, drop {
    bounty_id: ID,
    claimant: address,
    amount: u64,
}

public struct BountyRefunded has copy, drop {
    bounty_id: ID,
    creator: address,
    amount: u64,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    transfer::public_transfer(CheckerCap { id: object::new(ctx) }, ctx.sender());
}

// === Entry functions ===

/// Create a bounty and lock `payment` in escrow.
public fun create_bounty(
    payment: Coin<SUI>,
    title: vector<u8>,
    brief_blob_id: vector<u8>,
    deadline_ms: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let amount = payment.value();
    assert!(amount > 0, EZeroReward);
    assert!(deadline_ms > clock::timestamp_ms(clock), EDeadlinePast);

    let bounty = Bounty {
        id: object::new(ctx),
        creator: ctx.sender(),
        title,
        brief_blob_id,
        reward: payment.into_balance(),
        deadline_ms,
        status: STATUS_OPEN,
        claimant: option::none(),
        evidence_blob_id: vector[],
        verdict_blob_id: vector[],
        verdict_score: 0,
        attempts: 0,
    };
    event::emit(BountyCreated {
        bounty_id: object::id(&bounty),
        creator: bounty.creator,
        amount,
        deadline_ms,
    });
    transfer::share_object(bounty);
}

/// Submit proof of work. `evidence_blob_id` is the Walrus blob holding the
/// evidence bundle (links, screenshots, text) the AI checker will score.
public fun submit_proof(
    bounty: &mut Bounty,
    evidence_blob_id: vector<u8>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(bounty.status == STATUS_OPEN, EBountyNotOpen);
    assert!(clock::timestamp_ms(clock) <= bounty.deadline_ms, EBountyClosed);
    assert!(ctx.sender() != bounty.creator, ECreatorCannotClaim);

    bounty.claimant = option::some(ctx.sender());
    bounty.evidence_blob_id = evidence_blob_id;
    bounty.status = STATUS_SUBMITTED;
    bounty.attempts = bounty.attempts + 1;
    event::emit(ProofSubmitted {
        bounty_id: object::id(bounty),
        claimant: ctx.sender(),
        attempt: bounty.attempts,
    });
}

/// Record the AI checker's verdict. On a pass at or above the threshold
/// the escrow releases to the claimant in the same transaction. On a fail
/// the bounty reopens for another attempt and no funds move.
public fun submit_verdict(
    _cap: &CheckerCap,
    bounty: &mut Bounty,
    score: u64,
    verdict_blob_id: vector<u8>,
    ctx: &mut TxContext,
) {
    assert!(bounty.status == STATUS_SUBMITTED, ENotSubmitted);
    assert!(score <= 100, EScoreOutOfRange);

    let claimant = *bounty.claimant.borrow();
    let passed = score >= PASS_THRESHOLD;
    bounty.verdict_score = score;
    bounty.verdict_blob_id = verdict_blob_id;
    event::emit(VerdictRecorded {
        bounty_id: object::id(bounty),
        claimant,
        score,
        passed,
    });

    if (passed) {
        let amount = bounty.reward.value();
        let payout = coin::from_balance(bounty.reward.withdraw_all(), ctx);
        bounty.status = STATUS_PAID;
        transfer::public_transfer(payout, claimant);
        event::emit(BountyPaid { bounty_id: object::id(bounty), claimant, amount });
    } else {
        bounty.status = STATUS_OPEN;
        bounty.claimant = option::none();
        bounty.evidence_blob_id = vector[];
    }
}

/// Reclaim an unpaid bounty after the deadline (plus verdict grace if a
/// proof is awaiting judgement). Creator only.
public fun refund(bounty: &mut Bounty, clock: &Clock, ctx: &mut TxContext) {
    assert!(ctx.sender() == bounty.creator, ENotCreator);
    assert!(
        bounty.status == STATUS_OPEN || bounty.status == STATUS_SUBMITTED,
        EBountyClosed,
    );
    let now = clock::timestamp_ms(clock);
    if (bounty.status == STATUS_SUBMITTED) {
        assert!(now > bounty.deadline_ms + VERDICT_GRACE_MS, ENotExpired);
    } else {
        assert!(now > bounty.deadline_ms, ENotExpired);
    };

    let amount = bounty.reward.value();
    let payout = coin::from_balance(bounty.reward.withdraw_all(), ctx);
    bounty.status = STATUS_REFUNDED;
    transfer::public_transfer(payout, bounty.creator);
    event::emit(BountyRefunded {
        bounty_id: object::id(bounty),
        creator: bounty.creator,
        amount,
    });
}

// === Views ===

public fun status(bounty: &Bounty): u8 { bounty.status }

public fun reward_value(bounty: &Bounty): u64 { bounty.reward.value() }

public fun attempts(bounty: &Bounty): u64 { bounty.attempts }

public fun pass_threshold(): u64 { PASS_THRESHOLD }

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
