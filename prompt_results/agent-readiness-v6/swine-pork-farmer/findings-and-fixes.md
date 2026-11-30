# Findings and fixes — swine pork farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F13-01 — Low — Published FCR helper `feedForGainKg` has no live caller

**Finding (source-verified).** Published FCR helper `feedForGainKg` has no live caller. A repository-wide symbol search in current source finds only its definition and re-export; ration completeness/heat/bunk are consumed by `manageLivestockHusbandry`, and `weightAtAgeKg` drives cohort growth, so the advertised gain-to-feed figure never changes feed draw or settlement.

**Fix.** Consume `feedForGainKg` in the live cohort growth tick when converting gain to feed draw, or remove the public re-export and label it advisory in domain docs.

**Positive regression scenario (proposed).** Feed a growing swine cohort to market weight; assert feed draw equals `feedForGainKg(gain)` within rounding and gain reaches catalog market weight in-window.

**Negative regression scenario (proposed).** Pass negative/non-finite gain; assert helper is never invoked on the live path and no inventory/ledger mutation occurs.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
