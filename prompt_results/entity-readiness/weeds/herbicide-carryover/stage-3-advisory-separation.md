# Stage 3 — Advisory separation

**Question.** Is the boundary correct: decay is live and the residue is consumed by a planting-time plant-back gate (`carryoverPlantBackMet` returning `PLANT_BACK_RESIDUE`), while no re-entry or rotation advisory prices it?

**Gate verdict: Partial** (source-verified). The plant-back gate is live and the residue does reach settlement through yield factors, but there is no re-entry or crop-rotation advisory that prices it; the gate's clock has a source defect (HC-03) and the only writer is skipped on zoned fields (HC-01).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Plant-back days from state | `carryoverPlantBackDays(carryover) = round(clamp01(carryover) × CARRYOVER_PLANT_BACK_DAYS_PER_UNIT)`, with `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`; unrounded full-rate spray (0.25) → 8 days | `src/farmbench/engine/application-constraints.ts:444–455` | source-verified |
| Plant-back gate | `carryoverPlantBackMet(carryover, elapsedDays)` delegates to `plantBackMet` (`elapsed >= required`) | `src/farmbench/engine/application-constraints.ts:434–462` | source-verified |
| Live enforcement at planting | `plant_field` computes `requiredDays = carryoverPlantBackDays(field.herbicideCarryover ?? 0)`; if unmet it returns `PRECONDITION_FAILED` with `code: 'PLANT_BACK_RESIDUE'`, `requiredDays`, `elapsedDays`, `remainingDays`, a `waitUntil` day/year and `enablingTool: 'advance_one_day'` before creating the order | `src/farmbench/tools/registry/field-work.ts:285–341` | source-verified |
| Gate clock source | Elapsed is computed from the latest **completed `spray` work order** of any product, not from the persisted `plantBackAppliedDay/Year` and not filtered to herbicide products | `src/farmbench/tools/registry/field-work.ts:290–312` | source-verified (defect, HC-03) |
| Writer reachability | On a zoned field the scheduler fans `spray` to `applyZoneDECommit` and skips the whole-field completion that owns the carryover write; the opening field `F-001` is zoned, so the gate sees no residue there | `src/farmbench/engine/scheduler/index.ts:2664–2701`; `src/farmbench/engine/crop-zone-commit.ts:1886–1947`; `src/farmbench/engine/scenario.ts:726–745` | source-verified (defect, HC-01) |
| Persisted plant-back provenance exists | The spray writer stamps `plantBackAppliedDay/Year`, `plantBackRequiredDays`, `plantBackUntilDay/Year` from the label's `plantBackDays` | `src/farmbench/engine/crop-operations.ts:1017–1026, 1191–1206`; `src/farmbench/engine/state/field-state.ts:104–112` | source-verified |
| No re-entry advisory prices carryover | Re-entry is the spray label's `rei` (`reiUntilTickFromHours`, `field.rei`); no helper adds carryover to a re-entry horizon | `src/farmbench/engine/application-constraints.ts` (`reiUntilTickFromHours`); `src/farmbench/engine/crop-operations.ts:1183–1190` | source-verified |
| No crop-rotation advisory prices carryover | The only `check_rotation` tool is the livestock paddock rest/fence gate (`domain: 'livestock'`); no crop-rotation projection reads `herbicideCarryover` | `src/farmbench/tools/registry/housing.ts:1155–1165` | source-verified |
| Residue does reach settlement | `soilMemoryYieldFactor` applies `1 − 0.10 × carryover` to daily quality (agronomy) and `plantingFitness` applies `1 − 0.15 × carryover` at planting; both feed yield/grade cash | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869–1877`; `src/farmbench/engine/crop-completion.ts:851–857` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `plant_field` (gate); `get_field_status` / observation (read) | `src/farmbench/tools/registry/field-work.ts:255–341` | source-verified |
| Registration / availability | `field_work` domain, phase `*`, no state predicate; provider-visible | `src/farmbench/tools/registry.ts:1006`, `:1092` | source-verified |
| Handler | `plant_field` `invoke`: rejects with `PLANT_BACK_RESIDUE` before `createPlantingWorkOrder` | `src/farmbench/tools/registry/field-work.ts:280–344` | source-verified |
| Engine mutation | Decay in agronomy; spray writer stamps residue and plant-back provenance | `src/farmbench/engine/agronomy.ts:1525`; `src/farmbench/engine/crop-operations.ts:1212` | source-verified |
| Scheduler / Night caller | Agronomy tick decays; no scheduler involvement in the plant-back read | `src/farmbench/engine/tick.ts:83–125` | source-verified |
| Persisted state / invariants | `herbicideCarryover` (0..1), `plantBackAppliedDay/Year`, `plantBackRequiredDays`, `plantBackUntilDay/Year` | `src/farmbench/engine/state/field-state.ts:104–120`; `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Observation / alert | `herbicidePlantBackDays`, `herbicideDaysToSafe`, `herbicideCarryoverBand` from state; alert at ≥ 0.4 | `src/farmbench/engine/observe-alerts.ts:4675–4720`, `:2916–2930` | source-verified |
| Ledger / NAV settlement | Yield/grade cash through `soilMemoryYieldFactor` and planting fitness; no direct carryover cash line and no carryover NAV bucket | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/crop-completion.ts:857` | source-verified |

## Missing decision input (not credited beyond the gate)

- **No crop-sensitivity advisory.** The engine gates by elapsed days and a generic `carryover * 30` day count; it does not tell the agent which follow-on crops are sensitive, nor does it differentiate crop labels.
- **No re-entry advisory.** Carryover never extends the spray re-entry interval; re-entry is the label REI only.
- **No crop-rotation advisory.** Rotation guidance is payer-side (pathogen pressure, nitrogen credits) and never reads `herbicideCarryover`.
- These are reported as boundary gaps rather than crediting carryover with capabilities it does not have.

