# Findings and fixes — routine-procedures-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### RP-02

**Severity:** Medium · **Stage:** 1, 6

**Finding (source-verified; re-confirmed against current source).** `followUpDueDay` is written on complication records (`routine-husbandry.ts:268`) but has no reader (only two repo-wide matches at `:19,268`); no alert or enabling tool tells the agent a follow-up is due.

**Current symbol.** `routine-husbandry.ts:19,268`

**Fix (exact symbol).** Add `routineProcedureAlerts(state, day)` filtering `followUpDueDay <= day`, spread into `buildObservation` with `enablingTool: 'manage_livestock action:treat'`.

**Positive regression (proposed).** A complication due today raises a named alert naming the treat action.

**Negative regression (proposed).** A clean herd produces no procedure alert.

### RP-03

**Severity:** Low · **Stage:** 3, 5

**Finding (source-verified; re-confirmed against current source).** Handler duplicates species gating for three actions and emits `WRONG_SPECIES` (`registry-livestock-husbandry.ts:1364-1374`) while the engine emits `SPECIES_NOT_ALLOWED` (`routine-husbandry.ts:214-215`); complication/treatment ids (`proc-{day}-{procedure}` at `:257`) and procedure ids (`PROC-{year}-{day}-{procedure}` at `:261`) omit herd id.

**Current symbol.** `tools/livestock/registry-livestock-husbandry.ts:1364-1374`; `engine/routine-husbandry.ts:214-215,257,261`

**Fix (exact symbol).** Delete the handler-local set, forward the engine code, and include `yearIndex`/`herdId` in ids.

**Positive regression (proposed).** Denying dehorn on swine returns one stable code from both layers.

**Negative regression (proposed).** A valid procedure on a later day/year does not collide on id.

### RP-04

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No skilled-vs-under-skilled/skipped persona counterfactual; reference seeds 1-3 unprofitable.

**Current symbol.** `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact)

**Fix (exact symbol).** Publish a fixed-seed care-vs-skip lens with a reviewed floor.

**Positive regression (proposed).** Careful handling shows a positive NAV delta over skip.

**Negative regression (proposed).** Skip path shows non-positive delta and fails closed.

Severity tally (open): Medium 1, Low 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **RP-01 — resolved (source-verified).** Closed by: engine/livestock-sale-gate.ts#procedureAdjustedSaleCents is now applied in live livestock sale pricing, so a clean procedure history changes realized price.

Carried from the prior audit (still confirmed closed):
- Prior "procedure score consumed only by an invariant": resolved — `husbandryProcedureScore` is consumed by `livestock-welfare.ts#herdWelfare:190` and `#procedureSaleMultiplier:230`.
- Prior "`SKILL_TOO_LOW` names no recovery tool": resolved — handler emits `{ enablingTool: 'train_worker' }` at `registry-livestock-husbandry.ts:1415`.
- Prior "caller `skill` still advertised": resolved — `input-schema-fallbacks.ts:925` filters `skill` for `manage_livestock`; handler marks it `ignoredArgs` (`:1395`).
- Prior v4 caller-trusted skill / missing qualification / missing complication settlement / missing cap: resolved by `routineOperatorSkill`, `routineProcedureQualified`, `applyRoutineProcedure` and `MAX_PROCEDURES_PER_HERD`.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — routine-procedures farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| RP-01 | High | 4, 7 | `procedureSaleMultiplier(records, day) = 0.97 + score*0.06` is published into observation (`observe.ts:507`) but has no settlement caller; a clean procedure history cannot change realized price. Sole consumer beyond the definition is `observe.ts`; absent from `livestockSaleGate` and processing pricing. | `livestock-welfare.ts#procedureSaleMultiplier:226`; `observe.ts:54,486,492,507`; absent from `livestock-sale-gate.ts#livestockSaleGate` | Apply the multiplier in one shared sale-pricing seam so every outlet consumes the same persisted record. | Clean 20-record history yields a bounded higher live-animal sale price at equal health. | Empty/all-complicated history yields no premium and cannot exceed the clean quote. |
| RP-02 | Medium | 1, 6 | `followUpDueDay` is written on complication records (`routine-husbandry.ts:268`) but has no reader (only two repo-wide matches at `:19,268`); no alert or enabling tool tells the agent a follow-up is due. | `routine-husbandry.ts:19,268` | Add `routineProcedureAlerts(state, day)` filtering `followUpDueDay <= day`, spread into `buildObservation` with `enablingTool: 'manage_livestock action:treat'`. | A complication due today raises a named alert naming the treat action. | A clean herd produces no procedure alert. |
| RP-03 | Low | 3, 5 | Handler duplicates species gating for three actions and emits `WRONG_SPECIES` (`registry-livestock-husbandry.ts:1364-1374`) while the engine emits `SPECIES_NOT_ALLOWED` (`routine-husbandry.ts:214-215`); complication/treatment ids (`proc-{day}-{procedure}` at `:257`) and procedure ids (`PROC-{year}-{day}-{procedure}` at `:261`) omit herd id. | `tools/livestock/registry-livestock-husbandry.ts:1364-1374`; `engine/routine-husbandry.ts:214-215,257,261` | Delete the handler-local set, forward the engine code, and include `yearIndex`/`herdId` in ids. | Denying dehorn on swine returns one stable code from both layers. | A valid procedure on a later day/year does not collide on id. |
| RP-04 | Low | 7 | No skilled-vs-under-skilled/skipped persona counterfactual; reference seeds 1-3 unprofitable. | `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact) | Publish a fixed-seed care-vs-skip lens with a reviewed floor. | Careful handling shows a positive NAV delta over skip. | Skip path shows non-positive delta and fails closed. |

Severity tally: High 1, Medium 1, Low 2.

## Now fixed / resolved (verified in current source)

- Prior "procedure score consumed only by an invariant": resolved — `husbandryProcedureScore` is consumed by `livestock-welfare.ts#herdWelfare:190` and `#procedureSaleMultiplier:230`.
- Prior "`SKILL_TOO_LOW` names no recovery tool": resolved — handler emits `{ enablingTool: 'train_worker' }` at `registry-livestock-husbandry.ts:1415`.
- Prior "caller `skill` still advertised": resolved — `input-schema-fallbacks.ts:925` filters `skill` for `manage_livestock`; handler marks it `ignoredArgs` (`:1395`).
- Prior v4 caller-trusted skill / missing qualification / missing complication settlement / missing cap: resolved by `routineOperatorSkill`, `routineProcedureQualified`, `applyRoutineProcedure` and `MAX_PROCEDURES_PER_HERD`.
