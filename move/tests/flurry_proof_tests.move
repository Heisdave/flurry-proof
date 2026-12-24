#[test_only]
module flurry_proof::bounty_escrow_tests;

use flurry_proof::bounty_escrow::{Self, Bounty, CheckerCap};
use sui::clock;
use sui::coin;
use sui::sui::SUI;
use sui::test_scenario as ts;

const CREATOR: address = @0xC0FFEE;
const CONTRIBUTOR: address = @0xB0B;
const CHECKER: address = @0xA1;

fun setup(): ts::Scenario {
    let mut scenario = ts::begin(CHECKER);
    bounty_escrow::init_for_testing(scenario.ctx());
    scenario
}

fun create(scenario: &mut ts::Scenario, amount: u64, deadline_ms: u64) {
    scenario.next_tx(CREATOR);
    let clock = clock::create_for_testing(scenario.ctx());
    let payment = coin::mint_for_testing<SUI>(amount, scenario.ctx());
    bounty_escrow::create_bounty(
        payment,
        b"Lofi thread bounty",
        b"walrus-brief-blob",
        deadline_ms,
        &clock,
        scenario.ctx(),
    );
    clock.destroy_for_testing();
}

#[test]
fun pass_verdict_releases_escrow_to_claimant() {
    let mut scenario = setup();
    create(&mut scenario, 1_000_000_000, 10_000);

    scenario.next_tx(CONTRIBUTOR);
    let mut bounty = scenario.take_shared<Bounty>();
    let clock = clock::create_for_testing(scenario.ctx());
    bounty_escrow::submit_proof(&mut bounty, b"walrus-evidence-blob", &clock, scenario.ctx());
    clock.destroy_for_testing();
    ts::return_shared(bounty);

    scenario.next_tx(CHECKER);
    let cap = scenario.take_from_sender<CheckerCap>();
    let mut bounty = scenario.take_shared<Bounty>();
    bounty_escrow::submit_verdict(&cap, &mut bounty, 88, b"walrus-verdict-blob", scenario.ctx());
    assert!(bounty.status() == 2); // PAID
    assert!(bounty.reward_value() == 0);
    ts::return_shared(bounty);
    scenario.return_to_sender(cap);

    // Claimant received the full reward.
    scenario.next_tx(CONTRIBUTOR);
    let payout = scenario.take_from_sender<coin::Coin<SUI>>();
    assert!(payout.value() == 1_000_000_000);
    payout.burn_for_testing();
    scenario.end();
}

#[test]
fun fail_verdict_reopens_bounty_and_keeps_funds_locked() {
    let mut scenario = setup();
    create(&mut scenario, 500, 10_000);

    scenario.next_tx(CONTRIBUTOR);
    let mut bounty = scenario.take_shared<Bounty>();
    let clock = clock::create_for_testing(scenario.ctx());
    bounty_escrow::submit_proof(&mut bounty, b"weak-evidence", &clock, scenario.ctx());
    clock.destroy_for_testing();
    ts::return_shared(bounty);

    scenario.next_tx(CHECKER);
    let cap = scenario.take_from_sender<CheckerCap>();
    let mut bounty = scenario.take_shared<Bounty>();
    bounty_escrow::submit_verdict(&cap, &mut bounty, 42, b"verdict-fail", scenario.ctx());
    assert!(bounty.status() == 0); // OPEN again
    assert!(bounty.reward_value() == 500); // funds never moved
    assert!(bounty.attempts() == 1);
    ts::return_shared(bounty);
    scenario.return_to_sender(cap);
    scenario.end();
}

#[test]
#[expected_failure]
fun creator_cannot_claim_own_bounty() {
    let mut scenario = setup();
    create(&mut scenario, 500, 10_000);
    scenario.next_tx(CREATOR);
    let mut bounty = scenario.take_shared<Bounty>();
    let clock = clock::create_for_testing(scenario.ctx());
    bounty_escrow::submit_proof(&mut bounty, b"self-proof", &clock, scenario.ctx());
    clock.destroy_for_testing();
    ts::return_shared(bounty);
    scenario.end();
}

#[test]
fun expired_open_bounty_refunds_creator() {
    let mut scenario = setup();
    create(&mut scenario, 750, 1_000);
    scenario.next_tx(CREATOR);
    let mut bounty = scenario.take_shared<Bounty>();
    let mut clock = clock::create_for_testing(scenario.ctx());
    clock.set_for_testing(2_000);
    bounty_escrow::refund(&mut bounty, &clock, scenario.ctx());
    assert!(bounty.status() == 3); // REFUNDED
    clock.destroy_for_testing();
    ts::return_shared(bounty);
    scenario.next_tx(CREATOR);
    let payout = scenario.take_from_sender<coin::Coin<SUI>>();
    assert!(payout.value() == 750);
    payout.burn_for_testing();
    scenario.end();
}
