# Stage 11 — Byproducts and hive value

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Honey/pollination products; 25000 hive value + split increase residual asset | `catalog/data/apiary/apiary.json:10`, `engine/bees.ts:252` | source-verified |
| Splits create real new hive record with own pop/health/mites | `engine/bees.ts:325`, `deriveSplitReady` `:252` | source-verified |
| `deriveSplitReady` prevents splitting an unready colony | `engine/bees.ts:252` | source-verified |
| No manure-style stream for bees; invariant catches negative/duplicate hives/value | `state/invariants.ts:104`, `state/invariants-livestock.ts:514` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=split`; hive value read in status.
- **Registration/availability:** split requires ready colony; no manure tool for bees.
- **Handler:** `deriveSplitReady` gates split; new colony record created with independent state.
- **Engine mutation:** new hive in `apiary.json`; value discounted by health/pop/siting.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** hive records/value; `assertApiaryContracts`.
- **Observation/alert:** hive value/split readiness in `buildObservation`.
- **Ledger/NAV:** hive value counted once as asset; no double count on split.
- **Exact symbols:** `deriveSplitReady` `bees.ts:252`; `updateColony` `:325`; `assertApiaryContracts` `invariants-livestock.ts:514`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Splits create real hives with readiness gate (pass). No fabricated manure stream (pass). No negative/duplicate hive value (pass at source).
