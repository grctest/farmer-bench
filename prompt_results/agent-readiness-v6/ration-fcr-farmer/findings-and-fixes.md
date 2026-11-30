# Findings and fixes — ration-and-FCR farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### RF-03 — Low — `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'` on the …

**Finding (source-verified).** `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'` on the ingredient-name path. Applies to stage(s) 6.

**Fix.** Drive the hazard table from catalog feed profiles/product ids rather than hardcoded names; keep lot-level moisture/spoilage factors.

**Positive regression scenario (proposed).** A catalog mold-risk SKU is flagged hazardous at the feed call.

**Negative regression scenario (proposed).** The SKU still reports `hazardous:false`.

### RF-04 — Low — `gainPerKgFeed`/`herdRationStatus` have no live caller, so FCR is invisible in observation and NAV even though `evaluateRation` reaches gain

**Finding (source-verified).** `gainPerKgFeed`/`herdRationStatus` have no live caller, so FCR is invisible in observation and NAV even though `evaluateRation` reaches gain. Applies to stage(s) 1,5.

**Fix.** Expose a state-derived FCR readout in `get_herd_status`/observation with `enablingTool:'manage_livestock action=feed'`.

**Positive regression scenario (proposed).** Observation reports gain/kg for the current herd.

**Negative regression scenario (proposed).** No FCR value appears in any read tool.

### RF-05 — Low — Species keys diverge between growth and calibrated lifecycle tables (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`)

**Finding (source-verified).** Species keys diverge between growth and calibrated lifecycle tables (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`). Applies to stage(s) 5.

**Fix.** Normalize species ids through one resolver used by both tables and public helpers.

**Positive regression scenario (proposed).** A finish pig resolves the same curve in growth and calibrated reads.

**Negative regression scenario (proposed).** Detail-level and public reads disagree on the applicable curve.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **RF-02 — no ration/FCR lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,42 declares v6-ration-fcr-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **RF-01 — feedLivestock lot debits — resolved (source-verified).** Closed by: tools/livestock/registry-livestock.ts#feedLivestock (integer-share debits of consumedComponents lots; rejects short lots).
- **RF-06 — mineralBalancingDose callers — resolved (source-verified).** Closed by: engine/livestock-nutrition.ts + registry follow-ups.
- **RF-07 — sizeWater live (narrowed) — resolved (source-verified).** Closed by: engine/livestock-ration.ts#sizeWater via sizingShare in engine/livestock-tick-helpers.ts:187.
- **assessBunkSpace — resolved (source-verified).** Closed by: engine/livestock-husbandry.ts#herdDiscipline consumes #assessBunkSpace (:505).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
