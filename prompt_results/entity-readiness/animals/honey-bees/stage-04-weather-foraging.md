# Stage 4 — Weather and foraging conditions

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `forageWeatherFactor` + `apiaryBloomActive`, near-bloom 1.15 | `engine/bees.ts:608/:562` | source-verified |
| Nectar 0.08 kg/day gated by bloom/weather, read by daily tick/`updateColony` | `bees.ts:325`, `engine/tick.ts:80` | source-verified |
| Observation discloses forecast | `engine/observe.ts:2377` | source-verified |
| Weather persists into honey yield and `deriveWinterRisk` | `bees.ts:263`, `apiary-quality.ts` | source-verified |

## Full trace

- **Public tool/schema:** forecast tools + feed/plan_move actions.
- **Registration/availability:** weather provider-visible; apiary actions require colonies.
- **Handler:** `forageWeatherFactor`/`apiaryBloomActive` gate nectar; `updateColony` applies intake.
- **Engine mutation:** stores, health, honey yield, winter risk.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** colony stores/health; `assertApiaryContracts`.
- **Observation/alert:** forecast disclosed before foraging window.
- **Ledger/NAV:** honey yield value at settlement.
- **Exact symbols:** `forageWeatherFactor` `bees.ts:608`; `apiaryBloomActive` `:562`; `updateColony` `:325`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Bad weather suppresses nectar and pushes winter shortfall (pass). Observation discloses forecast (pass). Weather effects reach honey/winter risk, not cosmetic (pass).
