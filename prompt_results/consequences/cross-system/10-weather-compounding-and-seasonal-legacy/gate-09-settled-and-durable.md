# Gate 09 — Settled and durable

Repair cash, yield loss, indemnity, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Cash posting | repair and input cash posts once | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Indemnity once | aid and insurance keyed once | src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey |
| NAV durability | NAV survives snapshots and replay | src/farmbench/engine/scoring.ts#computeNav |
| Snapshot round-trip | legacy state persists in snapshots | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Hash stability | state hash covers legacy | src/farmbench/engine/facade.ts#stateHash |
| Invariant holds | invariants hold across rollover | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Pest settlement | pressure settles through night | src/farmbench/engine/pests.ts#advancePestPressure |
| Field settlement | soil settles through same tick | src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil |
| Block settlement | yield history settles yearly | src/farmbench/engine/perennial-blocks.ts#recordBlockYield |
| Balance assertion | ledger asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |

Verdict: Pass

Evidence class: source-verified
