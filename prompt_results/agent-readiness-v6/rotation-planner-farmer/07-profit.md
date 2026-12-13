# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Rotation differences reach quality and yield through the live agronomy and harvest paths, and lots settle through the ordinary sale gates. Whether a diverse sequence out-earns a tight one cannot be shown from source; the diversity lever itself is not wired.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | quality | - | `refinedRotationQualityFactor`, zone factor | quality | agronomy | history | - | yield | `agronomy.ts:1992-2008` | source-verified |
| Effective | yield ceiling | - | `continuousCornFactorForHistory` | yield | harvest | history | - | lot quantity | `yield.ts:75-86`; `crop-completion-harvest.ts:604-609` | source-verified |
| Executed | work orders | `plant_field`, `harvest_field` | planting/harvest entries | orders | scheduler | orders | - | fuel/wear/seed | `registry-work-order-planting.ts`; `field-work.ts` | source-verified |
| Settled | lot value | `sell_spot`, `settle_elevator` | `settledLotPriceCents` | grade/value | - | lot | refusal codes | cash | `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal mark | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun` | source-verified |
| Durable | four-season bound | - | `withFieldHistory` | slice(-4) | harvest | fieldHistory | - | - | `field-history.ts:27-49` | source-verified |
| Durable | year boundary | - | `assertStateInvariants` | validation | every tick | history/plans/zones | - | - | `state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertFarmPlanState` | source-verified |
| Repeatable | second season | same tools | same handlers | persisted history | next year | - | - | - | `field-history.ts:27-49` | source-verified |

## Trace

- Rotation history changes daily quality (`managementQuality`) and harvest yield (continuous-corn ceiling) on the live paths, which changes lot quantity/quality and then sale value and NAV.
- A diverse versus tight sequence would differ in those factors, but the diversity objective has no direct lever (RP-02) and the acceptance penalty is advisory by default (RP-01), so the comparison is not well-posed without a run.
- History is bounded to four seasons, plans and zone histories are validated at every tick, and a second season appends to the same bounded series.

## Findings

- **RP-11 (Medium, economic).** The persona's two headline controls (acceptance refusal and diversity) are not effective by default, so a measured profit difference between diverse and tight sequences could come from ordinary crop economics rather than rotation discipline. Profitability is not established.
