# Gate 9 — Settled and durable (sugar beet)

Verdict: **supported** by source structure; replay not re-probed.

## Trace tuple

- Public action: plant, harvest, store, protect, sell, till.
- Handler: planting/harvest/storage/sale completions; `ledger.ts#postLedgerEntry`.
- Idempotency: work orders settle once; harvest summary `fieldId:cropId:yearIndex`;
  `protectClampPaid` refuses a second paid call; sale consumes inventory with
  `consumeInventoryQuantity` (over-draw throws).
- Persisted state: root lot with `storageQuality`, clamp structure binding, `plowRequiredNext`,
  `fieldHistory`, ledger, receivables, harvest summaries (four-year retention).
- Invariants: `state/invariants.ts#assertStateInvariants`, root/clamp field checks in
  `state/invariants-sensing-marketing-water.ts`.
- Replay/rollover: lots and ledger are ordinary state; no reset at day 365.
- Observation: storage/field status.
- Buyer gate: consumeInventoryQuantity.
- Ledger/NAV: `computeNav`; a sale moves value to cash without a second posting.
- Exact symbols: `postLedgerEntry`, `consumeInventoryQuantity`.
- Evidence class: **source-verified**.

## Caveat

Duplicate scheduler completion, reflection retry and replay are asserted by these keys but were
not executed in this source-only pass.
