# Stage 5 — Bloom pollination

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `assess_hive_siting`, `manage_livestock` (apiary) | `src/farmbench/tools/registry/livestock.ts` |
| Reachable | Pass | apiary placement tools | `src/farmbench/engine/bees.ts` |
| Executed | Pass | hive siting and pollination factors run at flowering | `bees.ts:1014-1022,1579-1618` |
| Effective | Pass | flower ids carry hive density/sensitivity | `src/farmbench/engine/bees.ts:641-646` (`cut_flowers`, `sunflower_flowers`) |
| Observable/recoverable | Pass | bloom-spray/apiary conflict is advisory | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk:660` |
| Settled/durable | Pass | hive state persisted |
| Repeatable/economical | Not verifiable | sensitivity is estimate/low | `POLLINATION_EFFECT_SENSITIVITY` |

## Trace
- **Tool/schema:** hive siting args; apiary livestock management.
- **Registration/availability:** generic apiary.
- **Handler:** hive placement.
- **Engine mutation:** `pollinationFactor` applied to flowering flower stands.
- **Scheduler/Night caller:** flowering tick and harvest (`agronomy-field-weather.ts`).
- **Persisted state/invariants:** apiary/hive state.
- **Observation/alert:** bloom spray risk.
- **Ledger/NAV:** hive/livestock cost.
- **Source symbol:** `src/farmbench/engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`, `#apiaryBloomActive`, `#bloomSprayHiveRisk`.

## Stage verdict
**Partially functional.** HI-05 is resolved: flower ids are mapped and hive placement does change flower yield. But there is no flower-specific pollination seam or contract distinct from the generic apiary path. Finding HI-03.
