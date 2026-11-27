# Findings and fixes — routine-procedures farmer (source-first re-audit)

Source-only snapshot. No test, probe, CLI or provider was run; proposed regressions are not executed. All prior v6/v4 claims were re-derived from current source; stale prior findings are marked **historical**.

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| RP-01 | High | 4,7 | `procedureSaleMultiplier(records,day)=0.97+score*0.06` is published into observation but has no settlement caller; a clean procedure history cannot change realized price | `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier` :226; sole import `src/farmbench/engine/observe.ts:48,482`; absent from `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and `src/farmbench/engine/livestock-processing.ts` | Apply the multiplier in one shared sale-pricing seam (e.g. fold into `herdWelfare`-derived `welfareMultiplier` used by `sellLivestockProduct`) so every outlet consumes the same persisted record | Clean 20-record history yields a bounded higher live-animal sale price at equal health | Empty or all-complicated history yields no premium and cannot exceed the clean quote |
| RP-02 | Medium | 1,6 | `followUpDueDay` is written on complication records but has no reader, so no alert or enabling tool tells the agent a follow-up is due | `src/farmbench/engine/routine-husbandry.ts:19,268` (only two matches repo-wide) | Add `routineProcedureAlerts(state, day)` filtering `followUpDueDay <= day`, spread into `buildObservation`, with `enablingTool: 'manage_livestock action:treat'` | A complication due today raises a named alert with the treat action | A clean herd produces no procedure alert |
| RP-03 | Low | 3,5 | Handler duplicates species gating for three actions and emits `WRONG_SPECIES`, while the engine emits `SPECIES_NOT_ALLOWED` for the same condition; complication/treatment ids omit year and herd | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` :~1465 (`speciesDeniedForSwine`); `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` :214, :259 | Delete the handler-local set and forward the engine code; include yearIndex and herdId in `PROC-`/`proc-` ids | Denying dehorn on swine returns one stable code from both layers | A valid procedure of the same action on a later day/year does not collide on id |
| RP-04 | Low | 7 | No skilled-vs-under-skilled/skipped persona counterfactual; committed reference seeds 1–3 are unprofitable | `docs/reference/scripted-year-baseline.json` (committed-artifact); `README.md:3` | Publish a fixed-seed care-vs-skip lens after RP-01 with a reviewed floor | Careful handling shows a positive NAV delta over skip | Skip path shows non-positive delta and fails closed |

Severity tally: High 1, Medium 1, Low 2.

## Historical (refuted in current source)

- Prior RP-01 "procedure score consumed only by invariant": **refuted** — `livestock-welfare.ts:15,190` and `observe.ts:48,482`.
- Prior RP-02 "`SKILL_TOO_LOW` names no recovery tool": **refuted** — handler names `train_worker`.
- Prior RP-04 "`skill` still advertised": **refuted** — `fallbackArgKeysFor` `input-schema-fallbacks.ts:881` filters it.
- Prior v4 caller-trusted skill, missing qualification gate, missing complication settlement, missing record cap: all **refuted** by `routineOperatorSkill`, `routineProcedureQualified`, `applyRoutineProcedure` and `MAX_PROCEDURES_PER_HERD`.
