# Gate 9 — Settled and durable (alfalfa)

Verdict: **supported** by source structure; replay not re-probed.

## Trace tuple

- Public action: seed, cut, bale, store, sell, terminate.
- Handler: completion handlers plus `ledger.ts#postLedgerEntry`; forage provenance reconciliation in `forage.ts#advanceForageNight`.
- Idempotency: work orders settle once; harvest summary `fieldId:cropId:yearIndex` aggregates rather than duplicating; forage lots have monotonic sequence ids and bounded retention (`MAX_FORAGE_LOTS`, `MAX_FORAGE_TESTS`); sale consumes inventory with `consumeInventoryQuantity`.
- Persisted state: perennial stand, hay lots, `storageQuality`, `fieldHistory`, ledger, receivables, harvest summaries (four-year retention).
- Invariants: `state/invariants.ts#assertStateInvariants`; forage record bounds.
- Replay/rollover: the stand is explicitly preserved across year boundaries until stand-life expiry.
- Observation: `manage_forage` status.
- Buyer gate: consumeInventoryQuantity.
- Ledger/NAV: `computeNav` counts cash + inventory + perennial stand value + liabilities; a sale moves value without a second posting.
- Exact symbols: `postLedgerEntry`, `consumeInventoryQuantity`, `perennialStandValueCents`.
- Evidence class: **source-verified**.

## Caveat

Duplicate completion, reflection retry and replay are asserted by these keys but were not executed in this source-only pass.
