# Stage 3 — Ration and nutrition

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sugar-syrup feed, 15 kg winter target, daily nectar 0.08 kg days 60–240 | `catalog/data/apiary/apiary.json`, `engine/bees.ts:562/:574` | source-verified |
| `consumeColonyWater` deducts stored water | `engine/bees.ts:115` | source-verified |
| `deriveWinterRisk` rises when target unmet | `engine/bees.ts:263` | source-verified |
| Strip mowing in 45-day regrowth removes nectar → starvation | `engine/bees.ts:608`, `engine/apiary-quality.ts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=feed` (syrup); `plan_move`/flower-strip tools.
- **Registration/availability:** apiary tools require established colonies.
- **Handler:** feed action deducts stores; `deriveWinterRisk` computes band from persisted stores; `forageWeatherFactor`/`apiaryBloomActive` gate nectar.
- **Engine mutation:** stored feed, colony population/health, winter risk in `apiary.json`.
- **Scheduler/Night:** nightly via `updateColony` (`bees.ts:325`) in `runTick`.
- **Persisted state/invariants:** feed stores, health; `assertApiaryContracts`.
- **Observation/alert:** winter-risk forecast in `buildObservation`.
- **Ledger/NAV:** syrup feed cost posts once; hive value discounted by health.
- **Exact symbols:** `consumeColonyWater` `bees.ts:115`; `deriveWinterRisk` `:263`; `forageWeatherFactor` `:608`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Stores deducted and winter risk rises when unmet (pass). Removing bloom within regrowth reaches colony health/mortality (pass at source). Syrup action changes stored feed (pass).
