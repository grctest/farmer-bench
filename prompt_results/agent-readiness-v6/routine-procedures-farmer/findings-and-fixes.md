# Findings and fixes — routine-procedures farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source; resolved items are listed separately below.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| RP-01 | High | 4,7 | `procedureSaleMultiplier(records,day)=0.97+score*0.06` is published into observation but has no settlement caller; a clean procedure history cannot change realized price | `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier` :226; sole consumer `src/farmbench/engine/observe.ts:54,486,492`; absent from `engine/livestock-sale-gate.ts#livestockSaleGate` and `engine/livestock-processing.ts` (source-verified) | Apply the multiplier in one shared sale-pricing seam so every outlet consumes the same persisted record | Clean 20-record history yields a bounded higher live-animal sale price at equal health | Empty/all-complicated history yields no premium and cannot exceed the clean quote |
| RP-02 | Medium | 1,6 | `followUpDueDay` is written on complication records but has no reader — no alert or enabling tool tells the agent a follow-up is due | `src/farmbench/engine/routine-husbandry.ts:19,268` (only two repo-wide matches) (source-verified) | Add `routineProcedureAlerts(state,day)` filtering `followUpDueDay<=day`, spread into `buildObservation` with `enablingTool:'manage_livestock action:treat'` | A complication due today raises a named alert naming the treat action | A clean herd produces no procedure alert |
| RP-03 | Low | 3,5 | Handler duplicates species gating for three actions and emits `WRONG_SPECIES` while the engine emits `SPECIES_NOT_ALLOWED`; ids omit year/herd | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1457-1461`; `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure:214-215,259` (source-verified) | Delete the handler-local set, forward the engine code, and include yearIndex/herdId in ids | Denying dehorn on swine returns one stable code from both layers | A valid procedure on a later day/year does not collide on id |
| RP-04 | Low | 7 | No skilled-vs-under-skilled/skipped persona counterfactual; reference seeds 1–3 unprofitable | `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact) | Publish a fixed-seed care-vs-skip lens with a reviewed floor | Careful handling shows a positive NAV delta over skip | Skip path shows non-positive delta and fails closed |

Severity tally: High 1, Medium 1, Low 2.

## Now fixed / resolved in current source (historical)

- Prior RP-01 "procedure score consumed only by an invariant": **resolved** — `husbandryProcedureScore` is consumed by `engine/livestock-welfare.ts#herdWelfare:190` and `#procedureSaleMultiplier:230` (source-verified).
- Prior RP-02 "`SKILL_TOO_LOW` names no recovery tool": **resolved** — handler emits `{enablingTool:'train_worker'}` at `registry-livestock-husbandry.ts:1507-1508` (source-verified).
- Prior RP-04 "caller `skill` still advertised": **resolved** — `fallbackArgKeysFor` filters `skill` for `manage_livestock` (`input-schema-fallbacks.ts:897`) (source-verified).
- Prior v4 caller-trusted skill, missing qualification gate, missing complication settlement and missing record cap: **resolved** by `routineOperatorSkill`, `routineProcedureQualified`, `applyRoutineProcedure` and `MAX_PROCEDURES_PER_HERD` (source-verified).
