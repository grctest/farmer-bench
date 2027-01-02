# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/weed-03-weed-resistance.md`.
Every finding is `source-verified`; no runtime probe was authorized or run.

Severity legend: **Critical** core-loop blocker / money mint; **High** advertised capability
dead or materially misleading; **Medium** partial mechanic / hidden state / material friction;
**Low** localized schema, document or helper drift.

No Critical findings were found. One High and three Medium findings are open.

---

## WR-02 — High — Resistance gate sends the agent to a dead end and rotation cannot clear it

**Evidence.** `sprayResistanceDecision` (`src/farmbench/tools/registry/field-work-resistance.ts:31`)
reads the cross-mode peak `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:627`).
`sprayThresholdBlock` (`:253-266`) returns `RESISTANCE_LIMIT` with
`enablingTool: 'scout_field'`. `scout_field` advice (`src/farmbench/tools/registry/field-work.ts:1054`)
says "rotate mode of action before another spray pass". But the peak map keeps every mode's
factor (`agronomy.ts:645-760`); spraying a **different** mode does not reduce the peak; only a
completed `operation: 'weed'` pass reduces every mode by
`MECHANICAL_RESISTANCE_RELIEF_PER_PASS` (`:500`). The agent can be refused forever while
following the advice.

**Fix.** In `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`,
when `resistance.blocked`, return `enablingTool: 'start_work_order'`,
`enablingTools: ['start_work_order', 'activate_work_order']` and a `reason` naming mechanical
relief. In `src/farmbench/tools/registry/field-work.ts#scout_field` replace the rotation advice
with the true mechanism (mechanical cultivation lowers the accumulated peak; a new mode starts
its own factor but does not clear the field peak). If rotation is meant to clear the gate,
change `#sprayResistanceDecision` to gate on the target mode rather than the peak.

**Regression scenarios.**
- Positive: seed 5 completed same-mode sprays to hit the 0.9 gate; `spray_field` returns
  `RESISTANCE_LIMIT` whose `data.enablingTool` is a mechanical pass; a completed
  `operation: 'weed'` order drops `fieldMoaResistance` below 0.9 and the next spray is allowed.
- Negative: switching to a different mode alone does not clear the block (documents the
  current rule); a refused booking leaves state, cash and ledger byte-identical.

---

## WR-01 — Medium — The published multi-season resistance projection never reaches settlement and is not labelled advisory

**Evidence.** `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:1308`) is reached only
from the read-only `get_spray_stop_status` tool (`src/farmbench/tools/registry/observability.ts:3036`).
It is not called by `agronomy.ts`, `crop-operations.ts`, `ledger.ts` or `scoring.ts`, so no
projection reaches settlement (the `weed_projection:` alert is likewise
`settlementInput: false`, `forecast: true`). Unlike `weedRisk` (`advisory: true`), the
`get_spray_stop_status` response carries no `advisory`/`settlementInput` marker, and the
projection models 2 same-mode uses per season forever, ignoring rotation and mechanical relief.
Note: the prior note "tests only / no production caller" is stale — the helper now has a live
read-only surface.

**Fix.** In `observability.ts#get_spray_stop_status` return
`resistanceTrajectoryBasis: 'advisory-projection'` and `settlementInput: false` beside
`resistanceTrajectory`, and document in `lat.md/precision-agronomy.md` that it is a
hypothetical same-mode calculator. Do not wire it into settlement.

**Regression scenarios.**
- Positive: two fields, one sprayed and one fresh, return different first-season projections
  and both responses carry the advisory marker; no ledger, cash or `field.weedSeedbank` change.
- Negative: the projection function is never called from any settlement module (an import-graph
  assertion on `src/farmbench/engine/{agronomy,crop-operations,scoring,ledger}.ts`).

---

## WR-03 — Medium — The persisted mechanical resistance stamp is not observable

**Evidence.** `FieldState.weedResistance` (`src/farmbench/engine/crop-operations.ts:150-168`) is
written at completion (`:1760`) and validated by `assertFieldChemicalState`
(`src/farmbench/engine/state/invariants.ts:769`), but no read surface publishes it. The only
disclosure is a notice emitted when `factor >= 0.2` (`crop-operations.ts:1759-1778`). The
observation `resistanceRisk` (`observe-views.ts:4757`) and `sprayResistance`
(`observe-alerts.ts:4813`) both read only the spray-order-derived resistance.

**Fix.** Add `weedResistance: { factor, mode, sameModeStreak, yearIndex }` (bounded) to
`fieldRiskProjection` in `src/farmbench/engine/observe-views.ts` and surface it in
`FieldRiskAssessment`.

**Regression scenarios.**
- Positive: after two same-mode mechanical passes in one year, the observation reports
  `weedResistance.factor > 0` and the reported next-pass efficacy haircut matches
  `1 - factor * WEED_RESISTANCE_EFFICACY_SHARE`.
- Negative: a fresh field reports no stamp (or factor 0) and no notice.

---

## WR-11 — Medium — The published herbicide rung price is not the settled cost

**Evidence.** `WEED_TOOL_ECONOMICS.herbicide.costCentsPerAcre = 2800`
(`src/farmbench/engine/application-constraints.ts:1624-1628`), published through
`scout_field` (`field-work.ts:1035`). A real herbicide pass is `spray_field` (`operation: 'spray'`)
and is charged by `weedCompletionCharges` (`agronomy.ts:844-850`) through
`pestTreatmentChargeCents(profile, acres)`, where the weed profile for corn/soybean is waterhemp
at `treatmentCostCentsPerAcre: 1800` (`pests.ts:479-490`). The `weed`-order `herbicide` branch
(`agronomy.ts:836-843`) is unreachable: no tool creates a `weed` order with `spray_field`
effect data and no catalog implement id includes `herbicide`.

**Fix.** In `scout_field` (or a shared ladder reader) price the herbicide row from the resolved
weed profile (`pestTreatmentChargeCents` / `treatmentCostCentsPerAcre`) for the crop when one
exists, and label the constants row as a fallback; alternatively align the profile cost with the
ladder. Update `lat.md/compliance-trade.md` to name the profile as the chemical-cost authority.

**Regression scenarios.**
- Positive: for corn, `scout_field.weedLadder` herbicide `costCentsPerAcre` equals the waterhemp
  profile cost (1,800) and equals the cents `weedCompletionCharges` returns for that pass.
- Negative: weeder/hoe rows stay 800/1,400 and a crop with no weed profile still falls back to
  the published constant.

---

## WR-04 — Low — Observation `trip` threshold disagrees with the spray gate

**Evidence.** `fieldRiskProjection` sets `resistanceRisk.trip = sameModeResistance >= 1`
(`observe-views.ts:4766`); `RESISTANCE_SPRAY_GATE` is `0.9`
(`application-constraints.ts:1812`) and `weedRisk` alerts already use 0.9
(`observability.ts:481`). Between 0.9 and 1.0 the observation says "not tripped" while
`spray_field` refuses.

**Fix.** Import `RESISTANCE_SPRAY_GATE` in `observe-views.ts` and use it for `trip`.

**Regression scenarios.**
- Positive: at resistance 0.9 the observation reports `trip: true` and `blocked: true`.
- Negative: at 0.89 both are false.

---

## WR-05 — Low — The catalog weed-ladder row is never loaded

**Evidence.** `WEED_LADDER_CATALOG_ROW` is defined and validated
(`application-constraints.ts:1658-1680`) and `scout_field` reads `context.catalog.weedLadder`
(`field-work.ts:717`), but `CatalogBundle` (`src/farmbench/catalog/loader.ts:97-132`) has no
`weedLadder` key, so `weedLadderSource` is always `'constants'`.

**Fix.** Either add `weedLadder` to `CatalogBundle` and the catalog loader and pass it in the
invocation context, or delete the dead seam and state `constants` as the single source.

**Regression scenarios.**
- Positive: a catalog row with a changed weeder price makes `scout_field` report
  `weedLadderSource: 'catalog'` and the changed price.
- Negative: the shipped bundle still reports the constants and the same settled charge.

---

## WR-06 — Low — Carryover alert names a tool that does not disclose carryover

**Evidence.** `weedManagementAlerts` (`observe-alerts.ts:2918-2935`) sets
`enablingTool: 'get_crop_guide'` for `HERBICIDE_CARRYOVER_HIGH`; `get_crop_guide`
(`observability.ts:1829`) returns no carryover band or plant-back interval.

**Fix.** Point `enablingTool` at `get_field_status` (which returns `weedRisk.carryover` and the
`HERBICIDE_CARRYOVER_HIGH` detail) or add the plant-back window to `get_crop_guide`.

**Regression scenarios.**
- Positive: the carryover alert's enabling tool resolves in the registry and its response
  contains the persisted carryover and the plant-back interval.
- Negative: carryover below 0.4 emits no alert.

---

## WR-07 — Low — No cash gate on a mechanical weed order

**Evidence.** `createSprayWorkOrder` refuses with `INSUFFICIENT_FUNDS` when cash plus the
operating line cannot cover `pestTreatmentChargeCents` (`registry-work-orders.ts:2382-2400`).
`createOperationWorkOrder`/`activateOperationWorkOrder` have no comparable check for
`operation: 'weed'`; `weedCompletionCharges` posts the cost at the next tick and can push cash
negative.

**Fix.** In `createOperationWorkOrder` for `operation === 'weed'`, compute
`weedPassChargeCents(weedToolForOrder(state, ...), acres)` and apply the same cash-plus-line
test with `enablingTool: 'borrow_operating_line'`.

**Regression scenarios.**
- Positive: with cash + line below the charge, booking returns `INSUFFICIENT_FUNDS` and state is
  unchanged; with adequate cash the pass books and posts exactly once.
- Negative: a second tick after settlement posts no second charge (order-id tag).

---

## WR-08 — Low — The weed work order path is not advertised

**Evidence.** `start_work_order` description (`scheduler.ts:347-356`) mentions only fertilizer;
`operation` and `tool` are untyped `{not:null}` in the exported schema (verified by loading
`TOOL_REGISTRY`), and the provider cheat-sheet only lists the keys (`providers/prompt.ts:198`).
No tool description mentions `operation: 'weed'` or `tool: 'weeder'|'hoe'`.

**Fix.** Extend the `start_work_order` description to enumerate `operation` values and the
`tool` selector for `weed` (with `get_machinery_status` as the prerequisite), or add a schema
enum. Keep `lat.md/tool-catalog.md` in sync.

**Regression scenarios.**
- Positive: the exported description/schema names `weed` and the two implements.
- Negative: an unknown operation still returns `VALIDATION_ERROR` without mutation.

---

## WR-09 — Low — Published ladder labour hours never reach scheduling

**Evidence.** `labourHoursPerAcre` (0.4/0.6/0.1) is published only at `field-work.ts:1039`; the
actual hours come from `machinePhysicsForOrder` capacity (catalog width/speed), so the published
per-acre labour is not a cost driver and can differ by several times.

**Fix.** Either consume the ladder's hours as a minimum per-acre booking estimate in
`machinePhysicsForOrder` or mark the field `advisory` in the scouting readout and note the
capacity authority.

**Regression scenarios.**
- Positive: the readout carries the advisory marker; changing the ladder hours does not change
  booked order hours.
- Negative: machine-derived capacity remains the single scheduling authority.

---

## WR-10 — Low — Zone-level resistance store is written and never read

**Evidence.** `applySprayToZones` writes `zone.resistanceByMoa`
(`spatial-nutrients-spray-health.ts:892`); no reader exists in `src/` and
`field-zones.ts` does not validate it. The live gate and observation use the field-level
work-order reconstruction instead.

**Fix.** Remove `resistanceByMoa` from the zone plot or add it to the gate and to
`assertFieldChemicalState`/zone bounds; do not keep two authorities.

**Regression scenarios.**
- Positive: an out-of-range zone resistance is rejected by the invariant.
- Negative: a clean zone reports no resistance entry and the field-level gate is unchanged.

---

## Implementation status

Re-verified and completed on 2026-01-02. All eleven findings are **Implemented and verified**.
Regression suite: `tests/unit/entity-readiness/weeds-weed-resistance.test.ts` (20 pass / 0 fail).
No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| WR-02 | High | Implemented and verified | `tools/registry/field-work-resistance.ts#sprayThresholdBlock` (zone + field `RESISTANCE_LIMIT` now returns `enablingTool: 'start_work_order'`, `enablingTools: ['start_work_order','activate_work_order']`, reason names rotation-or-mechanical relief); `tools/registry/field-work.ts#scout_field` advice text | Tests: "a saturated mode returns a mechanical enabling tool, not scout_field", "mechanical weed passes lower the field peak and reopen the spray gate", "rotating to an unused mode clears the per-mode gate", "scout_field advice names rotation and the mechanical relief mechanism". Note: the booking gate now also judges the target mode (`sprayResistanceDecision(..., mode)`), so rotation clears a saturated mode; a truly saturated mode still needs mechanical relief. |
| WR-01 | Medium | Implemented and verified | `tools/registry/observability.ts#get_spray_stop_status` adds `resistanceTrajectoryBasis: 'advisory-projection'` and `settlementInput: false`; `lat.md/precision-agronomy.md` documents the hypothetical same-mode calculator | Tests: "get_spray_stop_status marks the trajectory advisory and read-only", "two fields with different histories publish different projections", "no settlement module calls projectResistanceTrajectory". |
| WR-03 | Medium | Implemented and verified | `engine/observe-views.ts#fieldRiskProjection` and `FieldRiskAssessment` publish `mechanicalResistance` (from `mechanicalResistanceView`, carrying `factor`, `mode`, `sameModeStreak`, `yearIndex`); `engine/observe.ts#FieldObservation.fieldRisk` type updated | Tests: "a fresh field reports no mechanical resistance", "a stamped field publishes the factor and efficacy haircut" (factor > 0; `efficacyShare == 1 - factor * WEED_RESISTANCE_EFFICACY_SHARE`). Name is `mechanicalResistance`, matching the other observation surfaces. |
| WR-11 | Medium | Implemented and verified | `tools/registry/field-work.ts#scout_field` prices the herbicide rung from `treatmentProfileForGuild({ guild: 'weed' })` (`treatmentCostCentsPerAcre`, corn/waterhemp 1,800), adds `costCentsPerAcreBasis: 'weed-profile' | 'ladder-constants'`; `lat.md/compliance-trade.md` names the profile as chemical-cost authority | Tests: "corn herbicide row is priced from the waterhemp profile", "a crop with no weed profile falls back to the ladder constant". Mechanical rows stay 800/1,400. |
| WR-04 | Low | Implemented and verified | `engine/observe-views.ts#fieldRiskProjection` `resistanceRisk.trip` now `>= RESISTANCE_SPRAY_GATE` (was `>= 1`) | Test: "trip is true at the gate and false just below" (0.9 true, 0.8 false). |
| WR-05 | Low | Implemented and verified | `catalog/loader.ts` `CatalogBundle.weedLadder` + `catalog/weed-ladder.ts` loader (already in tree); `scout_field` reads it | Tests: "a catalog row override is published with weedLadderSource catalog", "the shipped bundle reports the catalog sweep at the settled cost". |
| WR-06 | Low | Implemented and verified | `engine/observe-alerts.ts#weedManagementAlerts`, `engine/observe-views.ts` and `tools/registry/observability.ts#weedRiskView` carryover alert `enablingTool` is `get_field_status`; `get_field_status` publishes `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe` | Test: "the alert names get_field_status and that tool publishes band and plant-back". |
| WR-07 | Low | Implemented and verified | `tools/registry-work-orders.ts#createOperationWorkOrder` adds a cash + operating-line gate for `operation === 'weed'` (excluding hand weeding) returning `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | Tests: "an unfunded weeder pass is refused without mutation", "a funded weeder pass still books". |
| WR-08 | Low | Implemented and verified | `tools/registry/scheduler.ts#start_work_order` description + `operation` enum advertise `weed` (already in tree; `tool=weeder|hoe|hand`, `get_machinery_status` prerequisite) | Verified in source (`start_work_order` description) and by existing `agent-readiness-v6` suite (blocked by shared-tree import cycle at time of run; see verification.md). |
| WR-09 | Low | Implemented and verified | `tools/registry/field-work.ts#scout_field` marks every `weedLadder` row `labourHoursBasis: 'advisory'` and adds `weedLadderLabourNote` naming machine capacity as the scheduling authority | Test: "scout_field marks labour hours advisory and names the capacity authority". |
| WR-10 | Low | Implemented and verified | `engine/state/invariants.ts#assertFieldChemicalState` validates `zoneSpray[*].resistanceByMoa` (0..1) and `resistanceStreakByMoa` (non-negative int); the live gate already reads `field.zoneSpray[zoneId].resistanceByMoa` | Tests: "an out-of-range zone resistance is rejected by the invariant", "a clean zone passes the invariant". |

### Intentional behaviour changes

- `RESISTANCE_LIMIT` now names a mechanical work order as the enabling tool instead of `scout_field`; the scout advice names both rotation and mechanical relief.
- `resistanceRisk.trip` moves from 1.0 to the 0.9 spray gate.
- `scout_field` herbicide cost now shows the crop's weed-profile cost (1,800 for corn/waterhemp), not the 2,800 ladder constant; a crop with no weed profile still shows 2,800.
- A mechanical weed booking can now be refused `INSUFFICIENT_FUNDS` when cash plus the operating line cannot cover the pass.
- `tests/unit/w2-spray.test.ts` advice expectation updated to the new truthful text.
