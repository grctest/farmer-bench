# Findings and fixes — routine-procedures (68)

Ranked Critical > High > Medium > Low. All **source-verified** (grep/read).
RP-01 and the prompt-note fixed items are confirmed resolved and not re-opened.

## RP-02 (Medium, prompt-note still-open — CONFIRMED dead)

**Evidence.** `followUpDueDay` exists only at declaration
(`engine/routine-husbandry.ts:20`) and write (`:296`). Grep across `src/`:
2 matches, no reader — no observation alert, status field, Night pass, or
enabling tool.

**Exact fix.** Publish it: in `engine/observe.ts` procedure slice (or
`observe-alerts.ts` herd alerts) emit per-herd
`{procedureId, followUpDueDay, daysRemaining}` for complication records with
`followUpDueDay >= clock.day`, enabling tool `get_herd_status` (or
`manage_livestock action=treat` when withdrawal still active). Alternatively
delete the field — publishing is preferred (deadline is real).

**Proposed regressions.**
- Positive: seeded complication on day 100 → observation on day 100 lists
  follow-up due day 114 with enabling tool; day 115 → gone.
- Negative: clean procedures only → no follow-up entries on any surface.

## RP-G5 (Medium) — Complication leg bypasses affordability check; result understates cost

**Evidence.** Pre-check compares base only (`routine-husbandry.ts:259-265`);
complication posts a further 50% (311-329); handler returns base `costCents`
only (`registry-livestock-husbandry.ts:1428-1433`).

**Exact fix.** After the complication draw, before posting: if
`cash < costCents + complicationCostCents`, return
`{ok:false, code:'INSUFFICIENT_FUNDS'}` with both amounts (deterministic draw
is computed pre-posting, so no state changes). Return
`complicationCostCents` and `totalCostCents` in handler data.

**Proposed regressions.**
- Positive: cash = base+complication exactly (seeded complication) → OK,
  cash ends 0, both postings present, result total matches ledger sum.
- Negative: cash = base only, seeded complication → `INSUFFICIENT_FUNDS`,
  no record/posting/health change (clean-draw seed with same cash still succeeds).

## RP-G1 (Medium) — Routine actions undiscoverable; phantom pen_cleaning alert

**Evidence.** Description (`livestock.ts:91`) and `MANAGE_LIVESTOCK_ACTIONS`
(`registry-livestock.ts:3258-3289`) omit all five procedures;
`species-husbandry.ts:684` alert names `manage_livestock action=pen_cleaning`
with no handler-table key (falls to `VALIDATION_ERROR`,
`registry-livestock.ts:401`).

**Exact fix.** Add `dehorn, castrate, tag_id, hoof_trim, dental` to
`MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description (with
species/skill hints from `ROUTINE_PROCEDURES`). Either add
`pen_cleaning: routineProcedureHusbandry` to `HUSBANDRY_ACTION_HANDLERS`
(+ enum) or change the species alert enabling tool to
`husbandry_task task=pen_cleaning`. Preferred: wire the engine door and keep
the alert.

**Proposed regressions.**
- Positive: advertised enum contains `tag_id`; `manage_livestock
  action=pen_cleaning` on a feedlot with fresh claim succeeds like other routines.
- Negative: alert enabling-tool integrity check resolves every emitted
  `tool action=` reference (pen_cleaning included) against registry+actions.

## RP-G2 (Medium) — Owner/empty operator bypasses skill+qualification and wage

**Evidence.** `routine-husbandry.ts:125-135,165-180`: empty/owner →
skill 1, qualified. Named-worker path also skips `workerAvailable`
availability (contrast `stockOperatorQualified:152`).

**Exact fix.** Keep owner skill but require rested/available owner state via
the dispatcher owner-capability seam already applied to tools (documented
exemption is acceptable **if** published): in `routineProcedureHusbandry`
result data return `operatorId, operatorSkill, qualified` so the bypass is
visible/auditable; in `routineOperatorSkill`, return 0 for a named worker
who is not `workerAvailable`. Do not price owner labour.

**Proposed regressions.**
- Positive: named resting-unavailable worker with skill 0.8 → `SKILL_TOO_LOW`
  or availability code naming `manage_workforce`.
- Negative: owner performs dehorn → OK, result shows `operatorId:'owner',
  operatorSkill:1` (visible bypass, not silent).

## RP-G4 (Low) — Dead gate multiplier field; other outlets bypass procedure pricing

**Evidence.** `livestock-sale-gate.ts:312,434` writes `procedureMultiplier`;
grep finds no reader. Only 2 `procedureAdjustedSaleCents` call sites in
`src/` (registry-livestock:2480,2645).

**Exact fix.** Either delete the gate field and keep the two recomputing
call sites as the documented authority, or (preferred if parity intended)
price depth auction/processor and `sell_product` live-head legs through
`procedureAdjustedSaleCents` and delete recomputation in favour of
`gate.procedureMultiplier`.

**Proposed regressions.**
- Positive: herd with one complication sold via each live-head outlet →
  same procedure-adjusted per-head price (delta only from outlet base prices).
- Negative: no-procedure herd → multiplier exactly 1.0 on every outlet.

## RP-G3 (Low) — Procedure-score window ignores yearIndex

**Evidence.** `routine-husbandry.ts:191`: `day - record.day <= 365` on
day-of-year values; records carry `yearIndex` (291) unused by the score.

**Exact fix.** Compute ordinals: recent ⇔
`(clockYear*365+day) - (record.yearIndex*365+record.day) <= 365`, passing
yearIndex through `husbandryProcedureScore` callers
(`livestock-welfare.ts:198,238`, `observe.ts:525`, sale-gate:434).

**Proposed regressions.**
- Positive: complication day 10 y0 is excluded at day 20 y1 (age 375) →
  score returns to clean-only computation.
- Negative: record day 350 y0 still counts at day 20 y1 (age 35).

## RP-03 (Low, prompt-note still-open — CONFIRMED in part)

**Evidence.** Species codes: handler `WRONG_SPECIES` swine-only
(`registry-livestock-husbandry.ts:1364-1375`) vs engine `SPECIES_NOT_ALLOWED`
(`routine-husbandry.ts:233-235`). IDs: sequence scan + persisted
`procedureSequence` (245-254,334) prevent PROC reuse across the 20-cap, but
`invariants-extra.ts:558-572` checks cap/validity/day only — no duplicate-id
assertion.

**Exact fix.** Remove the handler swine pre-check (engine is authoritative)
or map both to one code (`SPECIES_NOT_ALLOWED`) at the handler boundary.
Add duplicate-id + `procedureSequence >= max suffix` assertions in
`assertExpansionState` procedure block.

**Proposed regressions.**
- Positive: swine `hoof_trim` and layer `dehorn` both return the single
  species code with `enablingTool` absent/consistent.
- Negative: hand-built state with duplicate PROC ids → invariant throws
  (writer paths unaffected).
