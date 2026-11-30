# Findings and fixes — herd-work-day farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### HW-01 — Medium — scheduleHerdWorkDay posts cost and appends a session; the registry schedule case never calls a work-order or scheduler API, so a booked session has …

**Finding (source-verified).** scheduleHerdWorkDay posts cost and appends a session; the registry schedule case never calls a work-order or scheduler API, so a booked session has no queue/activation path. Applies to stage(s) 2.

**Fix.** Create a queued work order with an actionable activation path in the schedule case, or rename the action/text to 'record session' so no scheduler execution is implied.

**Positive regression scenario (proposed).** A scheduled trim appears as a queued work order with a discoverable activation tool and runs at the next tick.

**Negative regression scenario (proposed).** A scheduled but uncompleted session stays incomplete and emits a due-session alert without charging twice.

### HW-02 — Medium — ignoredOperatorArgs is built from input skill/operatorSkill but included only in the OPERATOR_NOT_QUALIFIED return; a successful mutating call …

**Finding (source-verified).** ignoredOperatorArgs is built from input skill/operatorSkill but included only in the OPERATOR_NOT_QUALIFIED return; a successful mutating call returns no ignoredArgs for a caller-supplied skill never used for qualification. Applies to stage(s) 2,3,4.

**Fix.** Always include ignoredArgs for skill/operatorSkill on mutating herd-work actions, not only on failure.

**Positive regression scenario (proposed).** A call with skill=99 returns OK with ignoredArgs naming skill; qualification comes from worker state.

**Negative regression scenario (proposed).** An unqualified operator returns OPERATOR_NOT_QUALIFIED with enablingTool manage_workforce.

### HW-03 — Low — runDrenchDecision sets withdrawalTicks = Math

**Finding (source-verified).** runDrenchDecision sets withdrawalTicks = Math.round(14*4) for every product while TREATMENT_PRODUCT_RULES is consulted only for species compatibility, so product-specific withdrawal never reaches the sale gate. Applies to stage(s) 4.

**Fix.** Source withdrawalTicks from the matched TREATMENT_PRODUCT_RULES entry and expose a product-specific value in the result.

**Positive regression scenario (proposed).** A long-withdrawal product yields a longer sale gate than a short-withdrawal product.

**Negative regression scenario (proposed).** An unknown product is rejected before any treatment is recorded.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **HW-04 — feedHazardLotNotice helper-only — resolved (source-verified).** Closed by: engine/herd-work.ts#feedHazardLotNotice calls feedHazardTrigger and is invoked by advanceHerdForTick with uniqueNoticeId.
- **HW-05 — species cull weights / vaccineEfficacy / Night wiring — resolved (source-verified).** Closed by: engine/herd-work.ts species DEFAULT_CULL_WEIGHT_KG, re-exported vaccineEfficacy, and advanceHerdWorkNight called from createLaborSystem.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
