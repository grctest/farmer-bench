# Findings and fixes — integrated two enterprise farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F19-02 — Medium — The forage head-day budget is written by `setForageBudget` (`forage

**Finding (source-verified).** The forage head-day budget is written by `setForageBudget` (`forage.ts:1067-1092`) and read by `forageAlerts` (`forageCoverDays(state) < targetHeadDays / herdHeadCount`, 1170-1182) and the daily feed-cover observation (`observe-views.ts:2007`), but the `manage_livestock action=feed` path never checks it. An agent can feed far beyond the budget with no rejection or warning, so the cross-domain forage constraint is advisory rather than effective.

**Fix.** Enforce the budget in the feed care path (reject or warn with a specific code when consumption exceeds remaining budgeted head-days), or relabel the tool description and observation as advisory-only cover guidance.

**Positive regression scenario (proposed).** Set a budget covering the planned head-days and feed within it; assert no warning and correct inventory draw.

**Negative regression scenario (proposed).** Feed beyond the budget; assert a specific non-destructive rejection or warning with unchanged excess inventory.

## Resolved since the prior audit

- **F19-01 resolved** — pollination is settled at harvest via `harvestPollination` in `engine/crop-completion-harvest.ts:1004-1047` (symbol moved from `crop-completion.ts`); placement is no longer only a flowering-stage effect.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/scheduler/capacity.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
