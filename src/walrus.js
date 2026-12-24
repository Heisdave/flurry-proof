'use strict';
/**
 * Walrus evidence storage (testnet).
 *
 * Briefs, evidence bundles and verdict reports are stored as Walrus blobs;
 * only the blob IDs go on-chain in the Move escrow. Uses the public
 * testnet publisher/aggregator HTTP API (docs.wal.app): the publisher
 * pays testnet WAL/SUI, so uploads need no wallet and no capital.
 * Mainnet has no public unauthenticated publisher; production would run
 * an authenticated publisher or the upload relay. Testnet only here.
 */
const PUBLISHER = process.env.WALRUS_PUBLISHER
  || 'https://publisher.walrus-testnet.walrus.space';
const AGGREGATOR = process.env.WALRUS_AGGREGATOR
  || 'https://aggregator.walrus-testnet.walrus.space';

async function storeBlob(data, { epochs = 5, permanent = true } = {}) {
  const body = typeof data === 'string' ? data : JSON.stringify(data);
  const url = `${PUBLISHER}/v1/blobs?epochs=${epochs}${permanent ? '&permanent=true' : ''}`;
  const res = await fetch(url, { method: 'PUT', body });
  if (!res.ok) throw new Error(`Walrus publisher ${res.status}: ${await res.text()}`);
  const json = await res.json();
  const blobId = json.newlyCreated?.blobObject?.blobId
    || json.alreadyCertified?.blobId;
  if (!blobId) throw new Error(`Unexpected Walrus response: ${JSON.stringify(json)}`);
  return { blobId, readUrl: `${AGGREGATOR}/v1/blobs/${blobId}`, raw: json };
}

async function readBlob(blobId) {
  const res = await fetch(`${AGGREGATOR}/v1/blobs/${blobId}`);
  if (!res.ok) throw new Error(`Walrus aggregator ${res.status}`);
  return res.text();
}

module.exports = { storeBlob, readBlob, PUBLISHER, AGGREGATOR };
