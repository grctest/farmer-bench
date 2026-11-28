# Findings and fixes — planting-window farmer

Severity-ranked defects re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V28-01 | High | STILL OPEN | Caller-supplied final-planting override voids the late-planting insurance penalty | `registry-work-order-planting.ts#createPlantingWorkOrder:988-995,1068`; `timing-curves.ts#finalPlantingCoverage:969-979`; `crop-completion.ts:768-775` |
| V28-02 | Medium | STILL OPEN | `get_replant_advice` lets a caller planting day replace persisted stand truth | `observability.ts#getReplantAdvice:2469-2488`; `timing-curves.ts#replantTriggered` |
| V28-03 | Low | STILL OPEN | Coverage tools cited under stale registry owners | `finance.ts#financeToolEntries:1280`; `observe.ts:1134`; `scheduler.ts:335` |

## V28-01 — Caller-supplied final-planting override voids the late-planting insurance penalty (High, STILL OPEN)

**Evidence class:** source-verified.

`finalPlantingOverride` is read from `input['finalPlantingOverride'] ?? input['final_planting_override']` and coerced true from `true`/`"true"`/`1` (`registry-work-order-planting.ts:988-995`), stored into effectData at `:1068`, and passed as the `override` argument to `finalPlantingCoverage` at `crop-completion.ts:769-772`. That helper returns `covered` unconditionally when `override === true` (`timing-curves.ts:974`), so the `FINAL_PLANTING_VOID_FACTOR` 0.7 fitness penalty (`:982`, applied at `crop-completion.ts:773-775`) is skipped even for a post-deadline planting with no recorded cause. The past-final warning branch is also suppressed when the override is true (`registry-work-order-planting.ts:259-267`). No engine-recorded eligibility artifact is consulted. This is caller-trusted compliance and economics.

**Fix:** Derive the override from an engine-recorded eligibility artifact inside `createPlantingWorkOrder`; reject with `FINAL_PLANTING_OVERRIDE_UNSUPPORTED` when no such record exists. Remove the raw boolean from effectData and keep the past-final warning unconditional.

**Positive regression:** Plant on or before the final date: coverage `covered`, no override argument needed, yield factor unchanged.

**Negative regression:** Plant after the final date with `finalPlantingOverride:true` and no filed cause: coverage must be `void_uninsured`, the 0.7 factor applied, and the warning present.

## V28-02 — `get_replant_advice` lets a caller planting day replace persisted stand truth (Medium, STILL OPEN)

**Evidence class:** source-verified.

The read tool prefers caller `plantingDay` over `stand.plantingDay` (`observability.ts:2469-2472`) and feeds the caller value to `replantTriggered` (`:2479-2483`); crust loss prefers a caller-shaped `rainMmLast48h` field over `stand.crustRain48hMm` (`:2485-2488`). `replantRecommended` prefers a persisted `stand.replantRecommended` when present (`:2511-2512`), so the steering applies when that field is absent; the response still echoes the caller planting day. Two agents with the same stand can receive different verdicts/what-if data.

**Fix:** Ignore caller `plantingDay` for the verdict, or label it `whatIf` and return both engine-derived and hypothetical verdicts; read rain from persisted `stand.crustRain48hMm` only.

**Positive regression:** Call with no `plantingDay`: verdict uses `stand.plantingDay` and matches the completed stand.

**Negative regression:** Call with an extreme `plantingDay`: `replantRecommended` and echoed day must equal the no-argument call (or be clearly marked `whatIf`).

## V28-03 — Coverage tools cited under stale registry owners (Low, STILL OPEN)

**Evidence class:** source-verified.

The prompt maps `file_acreage_report` to `insurance.ts#insuranceToolEntries`, but current source registers it in `finance.ts:1280` (finance/M/A/E). `get_insurance_status` is in `observe.ts:1134`, `enroll_insurance`/`claim_prevented_planting` in `insurance.ts:66`/`:459`, and `activate_work_order` in `scheduler.ts:335`. Tool names and phases are correct; only ownership citations are stale.

**Fix:** Update the prompt/doc map to current owners using narrow symbol links (`finance.ts#financeToolEntries`, `observe.ts#observeToolEntries`, `insurance.ts#insuranceToolEntries`, `scheduler.ts`).

**Positive regression:** A lookup of `file_acreage_report` resolves to `finance.ts#financeToolEntries` with phase M/A/E.

**Negative regression:** A lookup under `insurance.ts#insuranceToolEntries` finds no such tool and reports a stale citation.
