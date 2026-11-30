# Findings and fixes — risk first insurance farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F16-02 — Low — `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escal

**Finding (source-verified).** `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escalated` (`emergency-response.ts:464-495`); later nights skip it because the guard requires `status === 'open'` (464). An incident the agent never answers stops accruing loss after the first missed deadline, so the risk model bounds an unmitigated event to a single charge.

**Fix.** If open-ended loss is intended, keep the incident in an unresolved-loss state and post one bounded charge per deadline with a dedupe key; if a single charge is intentional, disclose it in incident status/observation so the agent knows escalation stops accrual.

**Positive regression scenario (proposed).** Open an incident, miss the deadline, assert one loss posting and `escalated`; respond after escalation and assert 1.5x action cost.

**Negative regression scenario (proposed).** Miss two consecutive deadlines without responding; assert either a second deduplicated charge or an explicit disclosure that no further loss accrues.

## Resolved since the prior audit

- **F16-01 resolved** — `report_crop_loss` derives `documentsComplete` from `claimDocumentsFiledForCrop` (`insurance.ts`) and echoes caller flags in `ignoredArgs`; `insuranceAppealDecision` uses the same state-derived evidence.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Changed files: `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/tools/registry/insurance.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
