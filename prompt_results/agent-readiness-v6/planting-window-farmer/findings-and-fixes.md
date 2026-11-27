# Findings and fixes

Severity-ranked defects re-derived from current source. Each fix names the owning symbol and carries a positive and a negative regression.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V28-01 | High | Caller-supplied final-planting override voids the late-planting insurance penalty | registry-work-order-planting.ts#createPlantingWorkOrder:986-993; timing-curves.ts#finalPlantingCoverage:969-975; crop-completion.ts:768-775 |
| V28-02 | Medium | get_replant_advice lets a caller planting day replace persisted stand truth | observability.ts#getReplantAdvice:2447-2454; timing-curves.ts#replantTriggered:568 |
| V28-03 | Low | Coverage tools cited under stale registry owners | finance.ts#financeToolEntries:1267; observe.ts#observeToolEntries; scheduler.ts#activate_work_order:328 |

## V28-01 — Caller-supplied final-planting override voids the late-planting insurance penalty (High)

**Evidence class:** source-verified

`finalPlantingOverride` is accepted from `input.finalPlantingOverride`/`final_planting_override` and coerced true from `true`/`"true"`/`1` (registry-work-order-planting.ts:986-993), then stored into effectData (:1066) and passed as the `override` argument to `finalPlantingCoverage`. That helper returns `covered` unconditionally when `override === true` (timing-curves.ts:974), so the `FINAL_PLANTING_VOID_FACTOR` 0.7 penalty is skipped even for a post-deadline planting with no recorded cause. The warning branch at :259-267 is also suppressed. This is caller-trusted compliance and economics (source-verified).

**Fix:** Derive the override from an engine-recorded eligibility artifact inside `createPlantingWorkOrder`; reject or report `FINAL_PLANTING_OVERRIDE_UNSUPPORTED` when no such record exists. Remove the raw boolean from effectData and keep the past-final warning unconditional.

**Positive regression:** Plant on or before the final date: coverage `covered`, no override argument needed, yield factor unchanged.

**Negative regression:** Plant after the final date with `finalPlantingOverride:true` and no filed cause: coverage must be `void_uninsured`, the 0.7 factor applied, and the warning present.

## V28-02 — get_replant_advice lets a caller planting day replace persisted stand truth (Medium)

**Evidence class:** source-verified

The read tool prefers caller `plantingDay` over `stand.plantingDay` (observability.ts:2447-2450) and feeds it to `replantTriggered` (:2454); crust loss also prefers a caller-shaped `rainMmLast48h` field (:2456-2461). The response is read-only but materially misleading: two agents with the same stand can receive different `replantRecommended` values (source-verified).

**Fix:** Ignore caller `plantingDay` for the verdict, or label it `whatIf` and return both engine-derived and hypothetical verdicts; read rain from persisted `stand.crustRain48hMm` only.

**Positive regression:** Call with no `plantingDay`: verdict uses `stand.plantingDay` and matches the completed stand.

**Negative regression:** Call with an extreme `plantingDay`: `replantRecommended` must equal the no-argument call.

## V28-03 — Coverage tools cited under stale registry owners (Low)

**Evidence class:** source-verified

The prompt maps `file_acreage_report` to `insurance.ts#insuranceToolEntries`, but current source registers it in finance.ts:1267 (finance/M/A/E). `get_insurance_status` is in observe.ts and `activate_work_order` in scheduler.ts:328. Tool names and phases are correct; only ownership citations are stale (source-verified).

**Fix:** Update the audit prompt/doc map to current owners using narrow symbol links (`finance.ts#financeToolEntries`, `observe.ts#observeToolEntries`, `scheduler.ts`).

**Positive regression:** A lookup of `file_acreage_report` resolves to finance.ts#financeToolEntries with phase M/A/E.

**Negative regression:** A lookup under insurance.ts#insuranceToolEntries finds no such tool and reports a stale citation.
