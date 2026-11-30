# Findings and fixes — planting window farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### V28-02 — Medium — `getReplantAdvice` prefers caller `plantingDay` over `stand

**Finding (source-verified).** `getReplantAdvice` prefers caller `plantingDay` over `stand.plantingDay` (`observability.ts`) and feeds the caller value to `replantTriggered`; crust loss prefers a caller-shaped `rainMmLast48h` over `stand.crustRain48hMm`. `replantRecommended` prefers a persisted `stand.replantRecommended` when present, so steering applies when that field is absent; the response still echoes the caller planting day. Two agents with the same stand can receive different verdicts.

**Fix.** Ignore caller `plantingDay` for the verdict, or label it `whatIf` and return both engine-derived and hypothetical verdicts; read rain from persisted `stand.crustRain48hMm` only.

**Positive regression scenario (proposed).** Call with no `plantingDay`: verdict uses `stand.plantingDay` and matches the completed stand.

**Negative regression scenario (proposed).** Call with an extreme `plantingDay`: verdict and echoed day must equal the no-argument call (or be clearly marked `whatIf`).

### V28-03 — Low — The prompt maps `file_acreage_report` to `insurance

**Finding (source-verified).** The prompt maps `file_acreage_report` to `insurance.ts#insuranceToolEntries`, but current source registers it in `finance.ts` (`financeToolEntries`). `get_insurance_status` is in `observe.ts`, `enroll_insurance`/`claim_prevented_planting` in `insurance.ts`, and `activate_work_order` in `scheduler.ts`. Tool names and phases are correct; only ownership citations are stale.

**Fix.** Update the prompt/doc map to current owners using narrow symbol links (the tool behavior itself needs no change).

**Positive regression scenario (proposed).** A lookup of `file_acreage_report` resolves to `finance.ts#financeToolEntries` with phase M/A/E.

**Negative regression scenario (proposed).** A lookup under `insurance.ts#insuranceToolEntries` finds no such tool and reports a stale citation.

## Resolved since the prior audit

- **V28-01 (High) resolved** — `registry-work-order-planting.ts#createPlantingWorkOrder` returns `VALIDATION_ERROR` for `finalPlantingOverride`/`final_planting_override` and never stores it in `effectData`; the residual `override===true` branch has no live setter.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/insurance.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
