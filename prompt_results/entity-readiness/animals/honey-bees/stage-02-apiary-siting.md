# Stage 2 — Apiary siting and housing

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding HB-04 (no pre-establishment brief).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 30-colony ceiling, 25000 hive value, 20000 start pop, 80% health, 0.1 mite | `catalog/data/apiary/apiary.json`, `engine/bees.ts` | source-verified |
| Drift 0.1 / health loss 5 applied by `updateColony` | `engine/bees.ts:325` | source-verified |
| `hiveMoveStress`: −3 unplanned / −1 daylight | `engine/bees.ts:459` | source-verified |
| `consumeColonyWater` gates water need | `engine/bees.ts:115` | source-verified |
| `apiaryBloomActive` + near-bloom 1.15 from landscape/bloom | `engine/bees.ts:562` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=establish/plan_move`; siting/landscape tools.
- **Registration/availability:** apiary tools reachable after establishment; siting risks disclosed post-placement.
- **Handler:** `updateColony` applies drift/health; `hiveMoveStress` applies move penalties; `consumeColonyWater` gates need.
- **Engine mutation:** colony health/population/mites/water mutate in `apiary.json`.
- **Scheduler/Night:** nightly colony advancement via `runTick`.
- **Persisted state/invariants:** colony records; `assertApiaryContracts` (`invariants-livestock.ts:514`).
- **Observation/alert:** post-placement forage/siting disclosures; no single pre-establishment brief (HB-04).
- **Ledger/NAV:** move costs post once (`apiary-quality.ts:595`).
- **Exact symbols:** `updateColony` `bees.ts:325`; `hiveMoveStress` `:459`; `consumeColonyWater` `:115`; `apiaryBloomActive` `:562`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Drift/move/water penalties live (pass). Near-bloom factor depends on persisted landscape (pass). Agent cannot see siting risk before establishing (HB-04).
