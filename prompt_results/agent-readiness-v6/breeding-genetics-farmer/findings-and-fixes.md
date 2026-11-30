# Findings and fixes — breeding and genetics farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### BG-16 — Low — `advancedReproductionAlerts` emits timed-AI due/overdue events without `enablingTool`, so the resolving tool is not named

**Finding (source-verified).** `advancedReproductionAlerts` emits timed-AI due/overdue events without `enablingTool`, so the resolving tool is not named. Applies to stage(s) 1,4.

**Fix.** Add `enablingTool:'manage_livestock'` plus an `action=breed method=ai`/`transfer_embryo` hint to each alert, validated by `validateRegisteredToolReference`.

**Positive regression scenario (proposed).** An overdue protocol alert names the tool that resolves it.

**Negative regression scenario (proposed).** The alert still carries only id/kind/message/severity (current behavior).

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **BG-14 — no genetics lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,56 declares v6-genetics-index-selection-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **BG-17 — correct public sale surface — resolved (source-verified).** Closed by: tools/livestock/registry-livestock-sales.ts#sellLivestockProduct (public surface; sellLivestock is private).
- **BG-07 — donor genetics stamp — resolved (source-verified).** Closed by: engine/advanced-reproduction.ts#donorGeneticsStamp (:289, called :358).
- **BG-15 — hypothetical breeding candidates — resolved (source-verified).** Closed by: engine/livestock-genetics.ts#ledgerBreedingCandidates (:553) hypothetical-only.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
