# Findings and fixes — root crop storage farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F24-01 — High — `store_root_crop` accepts `clampCondition` (`protected`/`warm`/`wet`/`frozen`) or `frostPr

**Finding (source-verified).** `store_root_crop` accepts `clampCondition` (`protected`/`warm`/`wet`/`frozen`) or `frostProtection:true` from the caller and persists it on `storageQuality` — defaulting to `protected` when omitted — with no protection-specific structure, asset or posted cost requirement. `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps the label to 1 / 1.8 / 2.4 / 3 monthly loss, so a caller can self-declare `protected` (even by omission) and avoid spoilage for free. A generic root structure is required, but it is not conditioned on the declared clamp regime.

**Fix.** Require a persisted clamp/ventilation structure or a posted protection cost before accepting `protected`, or derive the condition from structure state and ignore caller labels; publish the condition in observation.

**Positive regression scenario (proposed).** Build a ventilated root storage with clamp protection and store a lot, asserting the protected multiplier applies.

**Negative regression scenario (proposed).** Store a lot with `clampCondition:"protected"` (or omitted) and no protection structure or cost, asserting rejection or a non-protected multiplier.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
