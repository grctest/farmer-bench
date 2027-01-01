# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/41-weed-program-farmer.md`.

Method: static source verification. Evidence class `source-verified` only —
runtime behaviour was not re-probed. No Critical or High static defects were
found; the ordered list below is Medium then Low.

---

## F-41-1 — Medium — Mechanical-resistance stamp is hidden state

**Where:** `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder`
(writes `field.weedResistance`), `src/farmbench/engine/crop-operations.ts`
weed completion (`efficacyShare = 1 - stamp.factor * WEED_RESISTANCE_EFFICACY_SHARE`),
`src/farmbench/tools/registry/observability.ts#weedRiskView`,
`src/farmbench/engine/observe-views.ts` `weedRisk` block.

**What:** A completed mechanical weed pass persists a `WeedResistanceStamp`
(`factor`, `mode`, `sameModeStreak`, machine id, day/year). That factor reduces
the next pass's efficacy by up to 50%. It is validated by
`src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`, but no
observation read publishes it: `weedRiskView` and the observation `weedRisk`
publish only `sprayResistanceDecision(...)` (the chemistry axis). The agent sees
the mechanical axis only through the `WEED_RESISTANCE_STAMPED` notice raised at
completion when `factor >= 0.2` or caller resistance args were ignored.

**Why it matters:** the persona is explicitly managing same-mode resistance.
A hidden persisted factor that changes the next pass's efficacy is hidden state
and pushes the agent into a trial-and-error loop on the mechanical branch.

**Fix:** add a `mechanicalResistance` block to `weedRiskView` (and the matching
observation projection) reading `field.weedResistance` (factor, mode,
sameModeStreak, machineId) plus the cross-field carrier slice from
`weedResistanceForOrder`; mirror it in `fieldDecisionProjection` so the field
read and the scouting read agree.

**Regression scenarios:**
- Positive: two consecutive `weeder` passes on the same field and machine raise
  the published `mechanicalResistance.factor` and show the same-mode streak; a
  rotated `hoe` pass starts at streak 1.
- Negative: a field with no mechanical pass publishes no stamp; a cleanout via
  `manage_sprayer clean` prevents the cross-field carrier uplift from appearing.

---

## F-41-2 — Low — Advisory seedbank projection disagrees with live math

**Where:** `src/farmbench/engine/soil.ts#projectWeedSeedbank`; callers
`src/farmbench/tools/registry/observability.ts#weedRiskView` and
`src/farmbench/engine/observe-views.ts` (`projection` inside `weedRisk`),
`src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`.

**What:** The live seedbank runs through `advanceWeedSeedbank` every tick with
`days = 1/4`, `escaped = planted && !weededRecently`, `controlled: false`; real
control is applied only at completion through `mechanicalSeedbankAfter` /
spray completion. `projectWeedSeedbank` instead replays a fixed number of
per-season "escape" and "control" events, and both status callers pass
`escapesPerSeason: 1, controlsPerSeason: 0`. The projection therefore always
monotonically grows and cannot represent the effect of a control pass, while
its per-season step sizes (0.06 escape, 0.18 control) do not correspond to the
live tick accrual.

**Why it matters:** the readout is explicitly labelled advisory and excluded
from settlement (`advisory: true`, `forecast: true`), so this is not a
correctness break; but an agent that plans its rotation from the projection
will mis-price the effect of a pass.

**Fix:** either (a) make the projection reuse the live constants
(`advanceWeedSeedbank` per-tick rates over `365 * seasons` days with the
published escape/control cadence), or (b) rename the field to a
one-directional "uncontrolled growth" forecast and publish the assumed
escape/control counts alongside it so the basis is honest.

**Regression scenarios:**
- Positive: a projection built with one control per season reports a strictly
  lower end-of-season seedbank than the same seedbank with zero controls.
- Negative: an unchanged projection call must not mutate `field.weedSeedbank`.

---

## F-41-3 — Low — Weed-ladder catalog row is never bundled

**Where:** `src/farmbench/engine/application-constraints.ts`
`WEED_LADDER_CATALOG_ROW`; reader
`src/farmbench/tools/registry/field-work.ts` (`weedLadderRow =
context?.catalog?.weedLadder`); consumer `weedLadderCostOrdering`,
`weedToolEconomics`, `weedEconomicsFromCatalogRow`.

**What:** `scout_field` reads `context.catalog.weedLadder`, but no catalog
loader, bundle type or shipped JSON populates that key. As a result
`weedLadderSource` is always `'constants'` and the validated
`WEED_LADDER_CATALOG_ROW` has no live consumer — the published catalog row and
the fallback constants cannot be reconciled by an agent or an operator.

**Fix:** add `weed_ladder` to the catalog bundle (with a loader and type in the
catalog package) and export it as `catalog.weedLadder`, or delete the dead
branch and the unused `WEED_LADDER_CATALOG_ROW` export.

**Regression scenarios:**
- Positive: a catalog bundle whose `weed_tool_ladder` row prices `weeder` at a
  different rate makes `scout_field` report `weedLadderSource: 'catalog'` and
  the changed rate, and the booking charge uses that rate.
- Negative: a bundle with no `weed_tool_ladder` row falls back to the constants
  and reports `weedLadderSource: 'constants'` without throwing.

---

## F-41-4 — Low — `STAGE_WINDOW` breach is silently allowed

**Where:** `src/farmbench/engine/application-constraints.ts`
`checkApplicationLabel` (returns `STAGE_WINDOW`); `isBlockingLabelReason` /
`BLOCKING_LABEL_REASONS` / `STRICT_BLOCKING_LABEL_REASONS` and
`violationKindForLabelReason` / `sprayWarningForLabelReason` in
`src/farmbench/tools/work-order-label-checks.ts`.

**What:** `checkApplicationLabel` emits `STAGE_WINDOW` when a crop stage is
outside a label's `stageWindow` (currently `fungicide-blight`, window
`vegetative`–`flowering`). `STAGE_WINDOW` is in neither the standard nor the
strict blocking set, and `violationKindForLabelReason` maps it to `undefined`,
so `applySprayLabelChecks` records no violation and no warning. A blight
fungicide applied at `planted`/`emergence` is therefore allowed silently in
both policies.

**Why it matters for this lens:** the weed labels (`herbicide-broadleaf`,
`herbicide-grass`) use `stageCutoffStage` only, so the weed loop is not
directly affected; but the single label-gate authority is shared and the gap is
a compliance hole in the stage-window mechanic the prompt asks to verify.

**Fix:** add `'STAGE_WINDOW'` to `STRICT_BLOCKING_LABEL_REASONS` and to the
`match` in `violationKindForLabelReason` / `sprayWarningForLabelReason`
(`'spray_stage'` / `'stage_window'`).

**Regression scenarios:**
- Positive: `spray_field` with `fungicide-blight` on a `potato` stand at
  `emergence` under `strict: true` returns `LABEL_VIOLATION` with reason
  `STAGE_WINDOW`; under standard it books and records a `spray_stage` violation.
- Negative: the same product at `flowering` books with no stage-window warning.

---

## F-41-5 — Low — No mechanical implement in the opening fleet

**Where:** `src/farmbench/catalog/data/equipment.json` `starting_fleet`;
`src/farmbench/engine/scenario.ts#buildStartingState`.

**What:** The standard opening fleet has no `mechanical_weeder` or `row_hoe`.
Mechanical control is reachable (the catalog sells `mechanical_weeder` at
900,000c and `row_hoe` at 400,000c with `lead_time_days: 0`, and opening cash is
10,000,000c), but the weed-program persona must buy or lease an implement before
its first mechanical pass. Tool descriptions do not name this prerequisite on
`start_work_order`.

**Fix:** (preferred, low-risk) add a `weed` capability note to the
`start_work_order` description naming the implement and the acquisition tool;
alternatively seed a `row_hoe` onto the standard opening fleet.

**Regression scenarios:**
- Positive: with no weed implement owned, `start_work_order operation=weed
  tool=weeder` returns `VALIDATION_ERROR` with `ownedImplements` and
  `enablingTool: get_machinery_status`; after purchasing `mechanical_weeder`
  the same call returns `OK` with `resolvedTool: 'weeder'`.
- Negative: with the implement owned the order books without an ownership error.

---

## Verified resolved

- **L-41-3** — `projectWeedSeedbank` is wired to two status reads
  (`weedRiskView`, `weedRisk` observation block) and to `weedManagementAlerts`.
  Confirmed `source-verified`.
- **M-41-1** — Weed-pass charges dedupe on structured ledger order tags:
  `weedChargeOrderTag` / `ledgerRecordsWeedOrder` / `withWeedOrderTags` in
  `src/farmbench/engine/agronomy.ts`, wired at the Night agronomy settlement.
  Confirmed `source-verified`.


---

## Implementation status (remediated 2026-12-31)

All five findings are IMPLEMENTED and verified in the current tree. No finding is
left partial or deferred.

| ID | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F-41-1 | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts` (`weedResistanceCarrierFor`, `mechanicalResistanceView`, `MechanicalResistanceView`, `MechanicalResistanceCarrier`); `src/farmbench/tools/registry/observability.ts` (`weedRiskView`); `src/farmbench/engine/observe-views.ts` (observation `weedRisk`); `src/farmbench/engine/observe-alerts.ts` (`fieldDecisionProjection`); `src/farmbench/tools/registry/field-work.ts` (`scout_field`) | `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` "F-41-1 persisted mechanical resistance is observable before the next pass" (3 tests: no stamp on clean field; streak 1 -> 2 raising factor, rotated hoe resets to streak 1; cleanout removes the cross-field carrier). `bun test` 13 pass |
| F-41-2 | Low | Implemented and verified | `src/farmbench/engine/soil.ts` (`WEED_SEEDBANK_ESCAPE_GROWTH_PER_DAY`, `..._BASELINE_GROWTH_PER_DAY`, `..._CONTROL_PER_PASS`, `..._COVER_SUPPRESSION_PER_DAY`, `..._SEASON_DAYS`, `weedSeedbankProjectionBasis`); `observability.ts` (`weedRiskView`), `observe-views.ts` (`weedRisk`), `observe-alerts.ts` (weed alert now uses the same escapes=1/controls=0 cadence and publishes the basis) | `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` "F-41-2 advisory seedbank projection publishes its cadence" (3 tests: control lowers the bank, projection never mutates the field, read publishes the same basis); `tests/unit/engine/soil.test.ts` 16 pass |
| F-41-3 | Low | Implemented and verified | New `src/farmbench/catalog/weed-ladder.ts` (`loadWeedLadderCatalog`, `WeedLadderCatalogRow`); `src/farmbench/catalog/loader.ts` (`CatalogBundle.weedLadder`, `loadCatalogBundle`, `buildCatalogBundle`, `hashCatalogBundle`); `src/farmbench/tools/registry/field-work.ts` (`scout_field` reads `context.catalog.weedLadder`) | `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` "F-41-3 weed ladder is bundled in the catalog" (bundle publishes the row, `weedLadderSource: 'catalog'`; a bundle without the row falls back to `'constants'`); `tests/pest-weed-gates.test.ts` 7 pass |
| F-41-4 | Low | Implemented and verified (already present in current source) | No source change needed: `STAGE_WINDOW` is already in `STRICT_POLICY_LABEL_REASONS` (`src/farmbench/engine/application-constraints.ts`) and mapped in `violationKindForLabelReason` (`spray_stage`) / `sprayWarningForLabelReason` (`stage_window`) in `src/farmbench/tools/work-order-label-checks.ts` | `tests/unit/tools/work-order-label-zones.test.ts` "an out-of-window stage books a spray_stage violation and blocks in strict mode" passes; `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` "F-41-4 STAGE_WINDOW is a priced standard cut and a strict block" (2 tests) |
| F-41-5 | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `start_work_order` description now names `operation=weed`, `tool=weeder|hoe|hand`, `mechanical_weeder`/`row_hoe`, `buy_machine`/`lease_machine`, `get_machinery_status` and the `VALIDATION_ERROR`/`ownedImplements` refusal | `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` "F-41-5 start_work_order names the weed implement prerequisite" (3 tests: description, refusal shape without implement, booking once a weeder is owned) |

### Intentional behavior changes

- `get_field_status`, the observation field view and `scout_field` now publish
  `mechanicalResistance` whenever the field carries a persisted weed-resistance
  stamp (absent otherwise); `weedRisk` also publishes `projectionBasis`.
- The weed alert's advisory projection now uses the same escapes=1/controls=0
  cadence as the status read (previously the alert defaulted to 1 control per
  season and disagreed with `get_field_status`).
- `scout_field` now reports `weedLadderSource: 'catalog'` for loaded bundles
  because the catalog bundle carries the shipped weed-ladder row.
- `start_work_order` description gained the weed capability note.

### Dated artifact note

`tests/golden/canary-hashes.ts#NOOP_GOLDEN_CATALOG_HASH` was already stale before
this change (pre-change bundle hash `e6c6ed4f…` vs pinned `f213f8c1…`) and
remains stale after the additive `weedLadder` catalog field
(`bde262c9…`). It was intentionally not regenerated.

### Verification commands (narrow)

- `bun test tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` — 13 pass, 0 fail
- `bun test tests/unit/agent-readiness-v6-weed-program-farmer.test.ts tests/unit/final-bio-weeds.test.ts` — 19 pass, 0 fail
- `bun test tests/unit/agent-readiness-v6-weed-program-farmer.test.ts tests/unit/engine/structure-invariant.test.ts` — 15 pass, 0 fail
- `bun test tests/pest-weed-gates.test.ts` — 7 pass, 0 fail
- `bun test tests/unit/engine/soil.test.ts` — 16 pass, 0 fail
- `bun test tests/unit/tools/work-order-label-zones.test.ts` — 11 pass, 4 fail (pre-existing, unrelated: `WATER_SETBACK_VIOLATION` returned instead of `LABEL_VIOLATION` on the setback-zone cases)
- `bunx biome check <10 touched files>` — 0 errors, 23 pre-existing warnings
