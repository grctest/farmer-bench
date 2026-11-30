# Verification — Herd-work-day farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/54-herd-work-day-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/herd-work.ts#herdWorkToolEntries#invoke` | status/schedule/weigh/trim/drench live; ignoredArgs only on rejection (HW-02). |
| `engine/herd-work.ts#scheduleHerdWorkDay#runWeighSession#runDrenchDecision#advanceHerdWorkNight` | Sessions persist; no work-order creation (HW-01); fixed withdrawal (HW-03); Night pass live. |
| `engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | Species-specific fallback; no caller weight can invent performance. |
| `engine/livestock-husbandry.ts#drenchEfficacy#TREATMENT_PRODUCT_RULES` | Efficacy/resistance live; product rules species-only in herd-work path (HW-03). |
| `engine/vaccine-efficacy.ts#vaccineEfficacy; engine/labor-system.ts#createLaborSystem` | Re-export and owner-only Night caller live; HW-05 resolved. |
| `engine/livestock-depth.ts#bodyConditionScore#bcsTrend#feedHazardTrigger; engine/livestock-tick.ts#advanceHerdForTick` | Condition/hazard helpers have Night callers; HW-04 resolved. |

## Findings removed or marked resolved

- **HW-04** (Low): feedHazardLotNotice calls feedHazardTrigger and is invoked by advanceHerdForTick with uniqueNoticeId; the helper-only concern no longer reproduces. **source-verified**
- **HW-05** (Low): Species-specific DEFAULT_CULL_WEIGHT_KG is used by runWeighSession, vaccineEfficacy is re-exported by herd-work.ts, and advanceHerdWorkNight is called from createLaborSystem. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/labor-system.ts (15:41), tools/registry/observe.ts (15:19), engine/livestock-depth.ts (18:21), engine/observe.ts (17:21), engine/observe-alerts.ts (17:09). No changed file removed HW-01/02/03; HW-04/05 remain resolved.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
