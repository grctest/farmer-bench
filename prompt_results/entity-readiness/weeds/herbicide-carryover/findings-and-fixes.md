# Findings and fixes — herbicide carryover

All findings are ranked by severity and are **source-verified** against current `src/`. No finding is runtime-probed or historical. Each finding carries an exact file/symbol fix and a positive and a negative regression scenario.

## Severity ladder used

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable or major compliance gap.
- **Medium** — partial mechanic, hidden state or material agent friction.
- **Low** — localized schema/document/helper drift.

## Summary

| ID | Severity | Stage | Title |
| --- | --- | --- | --- |
| HC-01 | **High** | 2, 3, 4, 5, 8 | Zoned spray completion never writes `herbicideCarryover` (entity dead on the canonical opening) |
| HC-02 | **High** | 2, 3, 4, 8 | Any labelled spray (insecticide/fungicide included) writes herbicide carryover |
| HC-03 | **Medium** | 3, 7 | Plant-back clock uses the latest spray of any product and ignores persisted plant-back stamps |
| HC-04 | **Medium** | 6 | `scout_field` omits carryover and the carryover alert's `get_crop_guide` target does not price it |
| HC-05 | **Low** | 4, 7 | No insufficient-cash gate for weeding-pass charges (post-completion debit only) |
| HC-06 | **Low** | 4 | `weedLadder` catalog override seam is unreachable (`weedLadderSource` is always `constants`) |
| HC-07 | **Low** | 7 | Mechanical weed rejections omit `enablingTool` |

---

## HC-01 — High: Zoned spray completion never writes `herbicideCarryover` (entity dead on the canonical opening)

**Stages:** 2 (dynamics), 3 (plant-back boundary), 4 (control decision), 5 (persistence), 8 (economics).

**Evidence (source-verified).**
- `ZONE_DE_OPS` includes `spray` (`src/farmbench/engine/crop-zone-commit.ts:159–168`). On a zoned field the scheduler fans a completed unzoned spray out per zone through `applyZoneDECommit` and then **skips** `applyCropWorkOrderCompletion` (`src/farmbench/engine/scheduler/index.ts:2664–2701`, guard `!(deGated && deZoned)`). A zone-scoped spray takes the same `applyZoneDECommit` path at zone completion.
- `applyZoneDECommit` `case 'spray'` (`src/farmbench/engine/crop-zone-commit.ts:1886–1947`) runs `applySprayToZones` → `writeZonePlots`, stamps per-zone PHI and consumes product. It never writes `field.herbicideCarryover`; there is no `herbicideCarryover` occurrence anywhere in `crop-zone-commit.ts`, `spatial-nutrients-spray-health.ts`, `scheduler/zone-commit.ts` or `spatial/grid-tick.ts`.
- The only carryover writer is `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:1212–1217`), which runs only from the whole-field `applyCropWorkOrderCompletion` that the zoned guard skips.
- Every opening field is zoned: `buildOpeningStripZonesForField` materialises two zones on `F-001` (`src/farmbench/engine/scenario.ts:223–245, 726–745`; `lat.md/crops.md` "materializes two opening zones on every field"). So the canonical opening field never accumulates residue.
- All consumers read only `field.herbicideCarryover`: the decay tick (`agronomy.ts:1525`), plant-back gate (`field-work.ts:285`), observation (`observe-alerts.ts:4675`), status (`observability.ts:458`), yield (`agronomy.ts:1869`) and planting fitness (`crop-completion.ts:857`). None sees a zone value.

**Impact:** on the canonical zoned field, a full-rate herbicide pass leaves `herbicideCarryover` at 0, the plant-back gate never fires, no yield drag is booked and no second-season residue exists. This is the entity's only writer being dead on the opening scenario — an advertised capability dead — so **High**, and the top blocker for this audit.

**Root cause:** duplicated E/D settlement paths (per-zone vs whole-field); only the whole-field `applySprayWorkOrderCore` owns the carryover write, and the zoned path neither mirrors it nor rolls a value back to the field scalar.

**Fix (exact):**
1. Extract the carryover calculation from `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:1212–1217`) into a shared pure helper (e.g. `carryoverAfterSpray({ current, productId, appliedRateLPerAcre, maxRateLPerAcre, underDosed })` in `src/farmbench/engine/application-constraints.ts`) that gates on herbicide products (see HC-02).
2. In `src/farmbench/engine/crop-zone-commit.ts` `applyZoneDECommit` `case 'spray'` (after line 1918), write the field scalar from the worked zone fraction: `field.herbicideCarryover = Math.min(1, (field.herbicideCarryover ?? 0) + workedFraction × carryoverAfterSpray(...))` (or apply once per order in the scheduler's `deGated && deZoned` branch with the order's full `workedFraction`, then skip if a prior zone commit already stamped it).
3. Add a schema/invariant equality test that a zoned and an unzoned pass of the same product/rate produce the same `field.herbicideCarryover` delta.

**Regression — positive:** on `F-001` (2 zones) with `herbicideCarryover` 0, complete a full-rate `herbicide-broadleaf` spray order; after all zone commits assert `field.herbicideCarryover ≈ 0.25` and an immediate `plant_field` returns `PLANT_BACK_RESIDUE` with `requiredDays: 8`.
**Regression — negative:** an unzoned field with the same spray must give the same 0.25, and a zoned field sprayed with `insecticide-generic` must leave `herbicideCarryover` at 0.

---

## HC-02 — High: Any labelled spray (insecticide/fungicide included) writes herbicide carryover

**Stages:** 2 (dynamics), 3 (plant-back boundary), 4 (control decision), 8 (economics).

**Evidence (source-verified).**
- `applySprayWorkOrderCore` computes `label = CROP_PROTECTION_LABELS[effectData.productId]` at `src/farmbench/engine/crop-operations.ts:989`, then writes residue at `:1212–1217`: `...(label === undefined ? {} : { herbicideCarryover: Math.min(1, (field.herbicideCarryover ?? 0) + (appliedRateLPerAcre / label.maxRateLPerAcre) * 0.25 + (subLabel.underDosed ? 0.1 : 0)) })`.
- The gate is `label === undefined`, not a herbicide check. `CROP_PROTECTION_LABELS` includes `insecticide-generic` (`src/farmbench/engine/application-constraints.ts:744–759`), `fungicide-generic` (`:761–774`) and `fungicide-blight` (`:776–790`) with max rates; so any label-bearing product increments carryover by up to 0.25 per full-rate pass.
- The local `isHerbicide` variable is computed later at `crop-operations.ts:1142` and is used only for the seedbank/large-weed branch (`:1241–1257`); the residue write never consults it.
- Downstream, `decayHerbicideCarryover` (`soil.ts:1338`), `carryoverPlantBackDays` (`application-constraints.ts:446`), the `plant_field` gate (`field-work.ts:285–341`), `soilMemoryYieldFactor` (`yield.ts:384–393`) and `plantingFitness` (`crop-completion.ts:851–857`) all consume the value without a product provenance check.

**Impact:** a fungicide or insecticide pass can block planting with `PLANT_BACK_RESIDUE` and impose up to ≈6 % yield drag on the next crop — a materially misleading state and a hidden false gate. It is not a money mint or crash, so **High**, not Critical.

**Fix (exact):** move the `isHerbicide` computation above the residue write (it already exists at `crop-operations.ts:1142`) and gate the residue spread on it, e.g. `...(label === undefined || !isHerbicide ? {} : { herbicideCarryover: ... })`, or extract a pure `carryoverAfterSpray({ current, productId, appliedRate, maxRate, underDosed })` helper in `src/farmbench/engine/application-constraints.ts` and call it only for herbicide products. This matches the comment and the seedbank branch that already distinguishes `isHerbicide`.

**Regression — positive:** on a clean field, complete a full-rate `insecticide-generic` (or `fungicide-generic`) pass; assert `field.herbicideCarryover` stays `0`, `plant_field` does not return `PLANT_BACK_RESIDUE`, and no planting-fitness penalty applies.
**Regression — negative:** on the same field, complete a full-rate `herbicide-broadleaf` pass; assert `field.herbicideCarryover` becomes `0.25` (min 1), and a planting attempt immediately after returns `PLANT_BACK_RESIDUE` with `requiredDays: 8`; an under-dosed herbicide pass must still add the `0.1` dose penalty.

---

## HC-03 — Medium: Plant-back clock uses the latest spray of any product and ignores persisted plant-back stamps

**Stages:** 3 (advisory boundary), 7 (recovery).

**Evidence (source-verified).**
- The `plant_field` gate finds `lastChemicalOrdinal` by filtering `state.workOrders` on `order.status === 'complete' && order.operation === 'spray'` (`src/farmbench/tools/registry/field-work.ts:290–302`); it does **not** filter to herbicide products and does not read `field.plantBackAppliedDay/Year`.
- If no completed spray order exists but `field.herbicideCarryover > 0` (for example a loaded snapshot or a seeded state), `elapsed = 0` and `waitUntilAbsolute` is `undefined`, so the rejection payload omits `waitUntilYearIndex`/`waitUntilDay` while still refusing planting until decay alone makes `requiredDays` 0 (`field-work.ts:303–341`).
- The persisted provenance that should own this exists: `plantBackAppliedDay/Year`, `plantBackRequiredDays` are stamped at `crop-operations.ts:1199–1206`, and `sprayLegalContextWithBuffer` already derives elapsed from them (`src/farmbench/tools/work-order-planning.ts:511–518`).
- Because the clock resets on **any** spray, a recent fungicide after an older herbicide pushes `elapsed` back toward 0 and can extend a residue plant-back wait that the herbicide itself had already satisfied.

**Impact:** false wait windows and missing recovery dates. The gate is still non-destructive and decays to pass, so **Medium**.

**Fix (exact):** in `plant_field` (`src/farmbench/tools/registry/field-work.ts:285–341`), derive `elapsed` from `field.plantBackAppliedYear/Day` when present (same formula as `work-order-planning.ts:511–518`), otherwise from the latest completed **herbicide** spray order (`effectData?.kind === 'spray_field'` and `effectData.productId.toLowerCase().includes('herbicide')`). Compute `waitUntil` from that application ordinal plus `requiredDays`; when no provenance exists, publish the decay-to-clear days (same loop as `herbicideDaysToSafe`) or at minimum the `remainingDays` with an explicit `waitUntilUnavailableReason` rather than omitting it silently.

**Regression — positive:** a field with a completed `herbicide-broadleaf` pass 7 days ago and a completed `fungicide-generic` pass 1 day ago, carryover 0.18 (required 5 d), must allow planting (elapsed 7 ≥ 5) and not report `PLANT_BACK_RESIDUE`; the same field with the fungicide absent must give the same result.
**Regression — negative:** a field with `herbicideCarryover = 0.25` and no work-order history must still be refused with `PLANT_BACK_RESIDUE`, and the payload must include a defined `waitUntil` (or a documented path to clear) rather than only `remainingDays`.

---

## HC-04 — Medium: `scout_field` omits carryover and the carryover alert's `get_crop_guide` target does not price it

**Stage:** 6 (observation and alerts).

**Evidence (source-verified).**
- `scout_field` returns weeds/insects/disease, resistance, `weedLadder`, epidemiology and advice but no `herbicideCarryover`, band, plant-back days or days-to-safe (`src/farmbench/tools/registry/field-work.ts:708–1065`; no carryover key in the return).
- `weedManagementAlerts` raises the carryover alert with `enablingTool: 'get_crop_guide'` (`src/farmbench/engine/observe-alerts.ts:2916–2930`); the field decision projection repeats the same hint (`src/farmbench/engine/observe-views.ts:5497–5505`).
- `get_crop_guide` returns stages, GDD targets, planting/harvest windows, intercrop options and advisory economics (`src/farmbench/tools/registry/observability.ts:1829–2050`); it has no carryover or plant-back section (verified by the absence of `carryover`/`plantBack` in its response builder).
- The state is not fully hidden: `get_observation` via `fieldDecisionProjection` and `get_field_status` publish it, so this is an observability/next-tool gap rather than a lost state.

**Impact:** an agent that follows scouting or the alert's enabling tool cannot see the residue or learn the plant-back wait/decay horizon; the effective path requires falling back to `get_field_status`. **Medium** (agent friction / hidden decision input).

**Fix (exact):** in `scout_field` (`src/farmbench/tools/registry/field-work.ts:1040–1050`), add the same state-derived block used by `fieldDecisionProjection` (`herbicideCarryover`, `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe`, `herbicideLastSprayDay/Year`, `herbicideDaysSinceSpray`) or extract that block to a shared helper in `application-constraints.ts`/`observe-alerts.ts` and call it from both. Either add a carryover/plant-back section to `get_crop_guide` (including the crop's sensitivity and the field's current wait) or change the two alert hints to `enablingTool: 'get_field_status'`.

**Regression — positive:** after a herbicide pass raises carryover ≥ 0.4, `scout_field` must return the residue, band, plant-back days and days-to-safe, and the alert's `enablingTool` must resolve to a tool whose payload includes the same numbers.
**Regression — negative:** on a clean field (`carryover` undefined/0), `scout_field` must report 0/`clear`, not omit the key or reuse a stale value, and `get_crop_guide` must remain a pure reference read with no mutation.

---

## HC-05 — Low: No insufficient-cash gate for weeding-pass charges (post-completion debit only)

**Stages:** 4 (economics), 7 (failure modes).

**Evidence (source-verified).**
- `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:347–386`) and the `weed` activation gate (`src/farmbench/tools/registry-work-order-activation.ts:904–1000`) do not read `state.finance.cashCents` and have no `INSUFFICIENT_CASH` branch.
- The charge is posted after completion: `weedCompletionCharges` (`agronomy.ts:804`) → `settleAgronomyCharges` posts debit `crop_protection` / credit `cash` (`agronomy-charges.ts:26–118`) and `agronomy.ts:2442` subtracts `totalChargeCents` from `finance.cashCents` without a floor.
- The tick invariant only requires cash to be a safe integer and to reconcile with the ledger (`invariants.ts:286–291`); negative cash is admitted.

**Impact:** the expected "insufficient cash" failure mode is absent for weed passes; an account can be overdrawn silently instead of receiving an actionable refusal. It is a settlement-model gap (not a mint), so **Low**.

**Fix (exact):** in `activate_work_order` (`registry-work-order-activation.ts` around the weed gate at `:904–1000`) preflight `const due = weedPassChargeCents(weedToolForOrder(...), order.acres)` and return `code: 'INSUFFICIENT_CASH'` with `{ dueCents, cashCents: state.finance.cashCents, enablingTool: 'get_finance_status' }` when `cashCents < due`, leaving state unchanged. (If preflight is undesirable by design, document the overdraft behaviour and the operating-line settlement path in the tool description instead.)

**Regression — positive:** set `finance.cashCents = 0` on a field with a completed weed order; `activate_work_order` (or the completion path) must return `INSUFFICIENT_CASH` and leave `finance.cashCents` and `ledger` unchanged.
**Regression — negative:** with enough cash, the same pass must still activate and post exactly one balanced `crop_protection`/`cash` entry.

---

## HC-06 — Low: `weedLadder` catalog override seam is unreachable (`weedLadderSource` is always `constants`)

**Stage:** 4 (control decision and economics).

**Evidence (source-verified).**
- `scout_field` reads `(context?.catalog as { weedLadder?: unknown } | undefined)?.weedLadder` (`src/farmbench/tools/registry/field-work.ts:717–719`) and reports `weedLadderSource: weedEconomicsFromCatalogRow(weedLadderRow) === undefined ? 'constants' : 'catalog'` (`:1043–1045`).
- `CatalogBundle` (`src/farmbench/catalog/loader.ts:97–138`) has no `weedLadder` field and no catalog loader populates it; `WEED_LADDER_CATALOG_ROW` is a constant mirror of `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1669–1680`).
- Therefore the cast always reads `undefined` at runtime, `weedToolEconomics` always falls back to constants, and `weedLadderSource` can only ever be `'constants'` — the published source flag is misleading.

**Impact:** catalog tuning cannot change ladder prices, and an agent sees a provenance field that never varies. Localized seam drift, **Low**.

**Fix (exact):** either add optional `readonly weedLadder?: unknown` to `CatalogBundle` with a loader that reads a `weed_tool_ladder` row and wires it into the context, or remove the cast and the `weedLadderSource` field and document that `WEED_TOOL_ECONOMICS` is the constants authority. Keep `WEED_LADDER_CATALOG_ROW` in sync if the JSON route is chosen.

**Regression — positive:** with a catalog bundle whose `weedLadder` row prices weeder at 900 ¢/ac, `scout_field` must return `weedLadderSource: 'catalog'` and the 900 value, and `weedPassChargeCents` must charge 900 ¢/ac.
**Regression — negative:** with no `weedLadder` row, `scout_field` must return `weedLadderSource: 'constants'` and the published 800/1,400/2,800 values unchanged.

---

## HC-07 — Low: Mechanical weed rejections omit `enablingTool`

**Stage:** 7 (failure modes and recovery).

**Evidence (source-verified).**
- `HOE_NON_ROW_CROP` (`registry-work-order-activation.ts:919–930`), `ROW_SPACING_MISMATCH` (`:932–946`), `CANOPY_CLOSED` (`:948–963`) and `WEED_TOO_LARGE_FOR_MECHANICAL` (`:983–998`) return specific codes and reasons but no `enablingTool`; the neighbouring `WEED_PRESSURE_BELOW_THRESHOLD` does include `enablingTool: 'scout_field'` (`:977`).
- No dispatcher post-processing adds the field to tool rejections.

**Impact:** specific, non-destructive rejections remain, but the machine-readable next step is missing for the most common mechanical dead ends. **Low**.

**Fix (exact):** add `enablingTool` to each payload in `src/farmbench/tools/registry-work-order-activation.ts:919–998`: `'spray_field'` for `WEED_TOO_LARGE_FOR_MECHANICAL`, `'configure_machine'` for `HOE_NON_ROW_CROP`/`ROW_SPACING_MISMATCH`, and `'scout_field'` (or `'manage_work_windows'`) for `CANOPY_CLOSED`.

**Regression — positive:** activating a hoe on a non-row crop or a mechanical pass with seedbank > 0.5 (large) must return the specific rejection code, `enablingTool` present and state unchanged.
**Regression — negative:** the below-threshold path must still return `WEED_PRESSURE_BELOW_THRESHOLD` with `enablingTool: 'scout_field'`, and a valid pass must still activate normally.


---

## Implementation status (2026-12-29+ verified)

All findings were re-checked against the current `src/` tree and closed as **Implemented and verified**, except for two findings that had already been closed by prior/parallel work in the shared tree and are now covered by a committed regression test.

| ID | Severity | Status | Files / symbols changed | Evidence |
| --- | --- | --- | --- | --- |
| HC-01 | High | Implemented and verified (already closed in the tree by the zoned-spray field settlement; regression test added) | `src/farmbench/engine/crop-operations.ts` (`applyZonedSprayFieldSettlement`), `src/farmbench/engine/scheduler/index.ts` (zoned spray settlement call) | `tests/unit/entity-readiness/weeds-herbicide-carryover.test.ts` > `HC-01 a zoned spray writes the field carryover scalar`: zoned `applyZoneDECommit` + `applyZonedSprayFieldSettlement` writes `herbicideCarryover = 0.25`, identical to the unzoned `applySprayWorkOrder` value. |
| HC-02 | High | Implemented and verified | `src/farmbench/engine/application-constraints.ts` (`isHerbicideProductId`, `herbicideCarryoverAfterSpray`); `src/farmbench/engine/crop-operations.ts` (residue write gated on `isHerbicide`) | `...weeds-herbicide-carryover.test.ts` > HC-02 tests: insecticide/fungicide full-rate passes leave carryover at 0; herbicide full-rate pass gives 0.25 (plant-back 8 days); under-dosed pass adds the 0.1 penalty. |
| HC-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`plant_field` gate: stamp-first anchor, herbicide-only work-order fallback, `herbicideDaysToSafe` + `waitUntilUnavailableReason` when unanchored); `src/farmbench/engine/soil.ts` (`herbicideDaysToSafe`, `herbicideCarryoverBand`); `src/farmbench/engine/observe-alerts.ts` uses the shared helpers | `...weeds-herbicide-carryover.test.ts` > HC-03 tests: an old herbicide plus a fresh fungicide pass allows planting (elapsed from the herbicide, not the fungicide); a loaded 0.25 residue with no history refuses `PLANT_BACK_RESIDUE` with `requiredDays: 8`, `herbicideDaysToSafe > 0` and `waitUntilUnavailableReason`. Updated stale fixture `tests/unit/r58-agent2-projections.test.ts` to use a herbicide spray order (was relying on any-spray reset). |
| HC-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`scout_field` returns `herbicideCarryover`, `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe`, last-spray stamps); `src/farmbench/engine/observe-alerts.ts` and `src/farmbench/engine/observe-views.ts` carryover alerts now name `get_field_status`; `src/farmbench/tools/registry/observability.ts` `get_field_status` row publishes band/plant-back/days-to-safe | `...weeds-herbicide-carryover.test.ts` > HC-04 tests: `scout_field` publishes residue 0.5 → band `caution`, plant-back 15, days-to-safe > 0; clean field publishes 0/`clear`; the `weed:F-001:carryover` alert's `enablingTool` is `get_field_status` whose payload contains the same four numbers. |
| HC-05 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (weed activation cash preflight `INSUFFICIENT_CASH` with `dueCents`, `cashCents`, `availableCreditCents`, `enablingTool: 'borrow_operating_line'`) | `...weeds-herbicide-carryover.test.ts` > HC-05 test: activation of a booked weed order with zero cash and no operating-line credit returns `INSUFFICIENT_CASH`, leaves the state unchanged and publishes `dueCents`. Uses the same cash+credit capacity as the booking-time gate. |
| HC-06 | Low | Implemented and verified (already closed in the tree: `CatalogBundle.weedLadder` is a typed, loader-populated row; regression test added) | `src/farmbench/catalog/loader.ts` (`weedLadder?: WeedLadderCatalogRow`, `loadWeedLadderCatalog()`), `src/farmbench/catalog/weed-ladder.ts` | `...weeds-herbicide-carryover.test.ts` > HC-06 test: shipped catalog reports `weedLadderSource: 'catalog'`; a catalog row pricing the weeder at 900 publishes 900; a catalog without the row falls back to `constants` (weeder 800, hoe 1400). |
| HC-07 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (`HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH` → `configure_machine`; `CANOPY_CLOSED` → `scout_field`; `WEED_TOO_LARGE_FOR_MECHANICAL` → `spray_field`) | `...weeds-herbicide-carryover.test.ts` > HC-07 test: large-weed mechanical refusal returns `WEED_TOO_LARGE_FOR_MECHANICAL` with `enablingTool: 'spray_field'` (booking-time gate already carries the same `enablingTool`). |

### Verification commands

- `bun test tests/unit/entity-readiness/weeds-herbicide-carryover.test.ts` — 10 pass, 0 fail.
- `bun test tests/unit/r58-agent2-projections.test.ts` — 1 pass (fixture updated to a herbicide spray order).
- `bun test tests/unit/engine/crop-care-expansion.test.ts` — 9 pass.
- `bun test tests/unit/final-cross-observation.test.ts tests/unit/backlog-r8-agent1.test.ts` — the carryover alert test passes; three unrelated flowering-projection tests fail from concurrent shared-tree edits (not this scope).
- `bunx biome format --write` / `bunx biome check` on the touched files — formatting applied; the remaining diagnostics are pre-existing noShadow/noUnusedImports from other workers' edits.

### Intentional behaviour changes

- Carryover is now added only by herbicide product ids, not by any label-bearing product.
- The plant-back clock is anchored on the persisted `plantBackAppliedDay/Year` stamp, else the latest completed **herbicide** spray order; a fungicide/insecticide pass no longer resets it. When no anchor exists the refusal publishes `herbicideDaysToSafe` and `waitUntilUnavailableReason` instead of silently omitting `waitUntilDay`.
- The carryover observation/status alert now points at `get_field_status`, which now publishes band, plant-back days and days-to-safe alongside the residue.
- `get_field_status` field rows gained `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe`.
- Weed activation refuses `INSUFFICIENT_CASH` when the pass cost exceeds cash plus unused operating-line credit (mirrors the booking-time gate).
