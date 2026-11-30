# Findings and fixes — regenerative no till cover crop farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F22-01 — Medium — `cropPlanLedgerVariance` sums debits from postings whose `memo` string contains `plan

**Finding (source-verified).** `cropPlanLedgerVariance` sums debits from postings whose `memo` string contains `plan.fieldId` (`.filter((posting) => posting.memo.includes(plan.fieldId))`). Field ids are not structured posting fields, so unrelated postings whose memo mentions the id are counted and relevant postings without it are omitted; the realized-cost and margin variances shown by `get_field_budget` can be wrong.

**Fix.** Add a structured `fieldId` (or posting tag) to ledger postings and filter on it instead of `posting.memo.includes(...)`; otherwise mark the variance advisory when no structured link exists.

**Positive regression scenario (proposed).** Record a plan, perform work on its field, and assert realized cost equals exactly the postings tagged with that field id.

**Negative regression scenario (proposed).** Create two fields whose ids are substrings of each other and assert each plan variance includes only its own field costs.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry/intercropping.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
