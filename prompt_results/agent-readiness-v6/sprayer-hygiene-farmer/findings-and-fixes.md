# Findings and fixes

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`.

Evidence classes: `source-verified`, `historical` (prior-audit lead re-checked). No `runtime-probed` claims. Prior leads H-36-1, H-36-2, the unregistered-sprayer gap and the per-machine contamination split are re-confirmed from current code.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| SH-01 | High | Invented apiary notice coverage — `apiaryId` never validated |
| SH-02 | High | Stored pesticide unlinked to inventory and caller-parametrised |
| SH-03 | High | Changeover gate bypassed by omitting the sprayer / unregistered machine |
| SH-04 | High | `sprayResidueRefusal` / `RESIDUE_REFUSAL` has zero callers — no outlet enforces it |
| SH-05 | Medium | Production efficacy reads the field roll-up, not per-machine contamination |
| SH-06 | Medium | Label violations persist when a spray booking is rejected downstream |
| SH-07 | Medium | `spray_field` drift gate uses regional weather; label checks use field weather |
| SH-08 | Medium | Boom-spill seam has no production caller or containment action |
| SH-09 | Medium | `manage_sprayer status` hides notice coverage / storage quantity |
| SH-10 | Low | `sprayChangeoverRefusal` exported but never called |
| SH-11 | Low | Provider schema drops `verb`; `legal` is untyped |
| SH-12 | Low | Hygiene invariant omits notices cap/uniqueness and per-machine bounds |
| SH-13 | Low | Duplicate registration reports `ALREADY_CONTAINED` |

---

## SH-01 [High] Pollinator notice coverage is invented

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (line 843) checks only that the field exists; `#pollinatorNoticeActive` (line 946) matches on `fieldId` and the 30-day window only. `apiaryId` is stored but never consulted. Callers: `src/farmbench/tools/registry/sprayer-hygiene.ts` (`notify` action), `src/farmbench/engine/crop-operations.ts:1098`, `src/farmbench/engine/bees.ts:1292,1875`, `src/farmbench/tools/registry-work-orders.ts:2473`.

**Evidence (`source-verified`):** a notice with any `apiaryId` (a typo, `""`, an unrelated id) makes `pollinatorNoticeActive` true for the field. That removes the 10 % bloom efficacy haircut in `crop-operations.ts` (`bloomWithoutNotice`) and flips `coordinated` in `bees.ts`, suppressing the drift-exposure branch at harvest settlement.

**Fix:** validate `apiaryId` against a real identity. In `notifyPollinators`, require the id to resolve to an active apiary/beekeeper record (colony, or the apiary contract/neighbour catalogue — whichever owner defines apiaries) and return `UNKNOWN_APIARY` with an enabling tool (e.g. `manage_bees` / `manage_community`). Change `pollinatorNoticeActive` to take the apiary/colony identity (or at least verify the recorded apiary still exists and is active) so a stale/invented record cannot count. Echo the resolved `apiaryId` and its identity on `manage_sprayer status`.

**Regression:** positive — post a notice for a real beekeeper apiary covering the field, then a spray in bloom is treated as covered. Negative — post a notice with an unknown/empty apiary id → `UNKNOWN_APIARY`, and `pollinatorNoticeActive` stays false (efficacy haircut and bee exposure remain).

## SH-02 [High] Stored pesticide is unlinked from inventory

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` (line 887), `#storageEfficacyFactor` (line 982); tool `src/farmbench/tools/registry/sprayer-hygiene.ts:157-186`; consumption at `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` reads `state.inventory` only.

**Evidence (`source-verified`):** `inventoryPesticide` charges cash (`quantityL × catalog price` or 1,200 c/L), appends a `PesticideStorageRecord`, and never creates or consumes an inventory lot. `shelfLifeDays` and `quantityL` are caller-chosen with no cap and no tie to a purchase. `storageEfficacyFactor` applies to every future spray of that product whenever any record exists — including fresh stock bought later — while never using `inventory` means the factor stays 1 forever. So the control is both bypassable and mis-targeted.

**Fix:** either (a) make `manage_sprayer inventory` record metadata on an existing, purchased inventory lot (require a `lotId`, derive quantity/expiry from that lot) and have `applySprayWorkOrderCore` select lots by FEFO and read expiry from the consumed lot, or (b) drop the parallel `storage` seam and bind quantities/expiry directly onto `InventoryLotState`. Add unit bounds (integer litres, bounded `shelfLifeDays`).

**Regression:** positive — a purchased lot with expired expiry lowers only the efficacy of a spray that consumes that lot. Negative — an `inventory` call with a quantity/shelf-life not matching a real lot is rejected (or cannot affect a spray of a different lot).

## SH-03 [High] Changeover gate is bypassable

**Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` lines 2115-2127 (`sprayerMachineId = resolvedSprayer?.machineId ?? ''; changeoverReason(state, sprayerMachineId, productId)`), with `sprayChangeoverRefusal`/`changeoverReason` (`sprayer-hygiene.ts:320,331`) and activation in `registry-work-order-activation.ts` (no re-check).

**Evidence (`source-verified`):** `changeoverReason` returns `undefined` when `hygieneFor(state)?.machines.find(machineId)` is absent. Therefore: omitting `machineId`/`implementId`, naming only a power unit, or spraying with a sprayer that was never registered into the hygiene seam all skip the gate. `recordSprayResidue`'s claim that "hygiene is never opt-in" is contradicted by the create-time gate. This absorbs the prior Medium "unregistered sprayer skips the changeover gate".

**Fix:** resolve the applying sprayer from the machine actually bound at activation (not just caller input), and in `createSprayWorkOrder` / `activateOperationWorkOrder` look up the sprayer's hygiene record; auto-register a delivered sprayer on first use so an absent record does not mean "clean". If no sprayer can be resolved, refuse activation rather than silently skipping the gate. (A stricter alternative: reject a spray work order with no resolvable sprayer.)

**Regression:** positive — a tractor-only or sprayerless spray is refused; a registered sprayer with incompatible residue blocks until `manage_sprayer clean`. Negative — same-mode repeat proceeds.

## SH-04 [High] Severe residue refusal has no consumer

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` (line 464), `RESIDUE_REFUSAL` (420), `RESIDUE_REFUSAL_THRESHOLD` (427). Zero callers in `src/` or `tests/`. `lat.md/compliance-trade.md` claims "severe spray residue refuses every outlet with `RESIDUE_REFUSAL` via `sprayResidueRefusal`".

**Evidence (`source-verified`):** only the definition matches; no sale, harvest, donation, collateral or feed path calls it. A contaminated field's lot can be sold normally, so the advertised compliance gate is dead.

**Fix:** wire `sprayResidueRefusal` into the shared `lotConsumptionBlock` / outlet gate chain (or call it beside `lotGradeHoldQuarantineBlock` in `src/farmbench/engine/food-safety.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `community.ts` donation, `lender.ts` collateral), keyed by the field that produced the lot, and surface the refusal with `enablingTool: 'manage_sprayer clean'`. If the intended semantics is only efficacy dockage, correct the docstring/doc instead of exporting an unused gate.

**Regression:** positive — a field with contamination > 0.1 refuses `sell_spot`/`donate` with `RESIDUE_REFUSAL`, then succeeds after a recorded cleanout. Negative — a clean field sells normally.

## SH-05 [Medium] Production efficacy reads the field roll-up

**Where:** `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` calls `sprayEfficacyMultiplier(state, productId, fieldId, completedClock)` with no machine id; `sprayer-hygiene.ts#contaminationFactor` (line 398) falls back to `contaminationByField[fieldId]` when the per-machine map has no entry. Production callers: `agronomy.ts:1680` and `:2277`.

**Evidence (`source-verified`):** cleaning machine A recomputes `contaminationByField` from remaining machines (`cleanSprayer`), but `sprayEfficacyForField` has no machine, so a per-machine debit from machine B (or an orphan `recordContamination` with no machine) still lowers the field's production efficacy. The per-machine split is written but not read by production.

**Fix:** either pass the applying machine id into `sprayEfficacyForField` (from the last completed spray order's `effectData.sprayerMachineId`) or stop writing `contaminationByMachine` and define one field-level contamination authority. Do not have `contaminationFactor` fall back to the field roll-up when a machine id is supplied.

**Regression:** positive — cleaning machine A leaves machine B's debit intact and production reads B's debit for B's field. Negative — a clean field with no contamination returns `1`.

## SH-06 [Medium] Rejected spray bookings leak label violations

**Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` — `applySprayLabelChecks` returns `flagged` (lines ~2345-2370), then `createOperationWorkOrder(flagged, …)`; any non-OK/non-QUEUED return from `createOperationWorkOrder` returns `state` = `flagged` (e.g. `createOperationWorkOrder` lines 1001-1140) and the dispatcher commits `result.state` (`runner/dispatcher.ts:1655-1680`).

**Evidence (`source-verified`):** a spray refused for a work-window / capacity / trafficability reason still adds its advisory `recordViolation` rows to the returned state, so a rejected call charges inspection-lottery exposure. The `INSUFFICIENT_FUNDS` branch correctly returns the pre-flagged `state`, but the downstream `createOperationWorkOrder` rejections do not.

**Fix:** keep label-check results in a side value; rejections must return the original `state` (as `INSUFFICIENT_FUNDS` does), only applying `flagged` once creation succeeds. Add a regression asserting `state` is identity-equal before/after a rejected booking.

**Regression:** positive — booking a spray that fails `LIGHTNING_WINDOW`/`SOIL_TRAFFICABILITY` leaves no new violation. Negative — a booked spray still records its advisory violation and warning.

## SH-07 [Medium] Drift gate uses regional weather, label checks use field weather

**Where:** `src/farmbench/tools/registry/field-work.ts` lines ~360-375 calls `dailyWeather(seed, day)` for the `sprayDriftDecision` gate, while `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` and `checkZoneSprayBlocks` call `sprayDecisionWeather(field, seed, day)` (field microclimate + regime). Settlement `applySprayWorkOrderCore` also uses `sprayDecisionWeather`.

**Evidence (`source-verified`):** the same field can be refused by the drift gate on regional wind but pass the label wind check on the field weather, or vice versa. A per-field microclimate, which `weather.ts#fieldWeather` exists to model, is ignored by the gate that decides whether to spray.

**Fix:** have `spray_field` use `sprayDecisionWeather(field, seed, day)` (or `weatherForField` with the same regime resolver) for `driftComplaintRisk`/`sprayDriftDecision` so gate and settlement read one weather authority.

**Regression:** a field whose microclimate differs from regional weather returns the same drift decision from `get_drift_risk`/`spray_field` and from the label checks.

## SH-08 [Medium] Boom-spill seam is unwired

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill` (508), `#containBoomSpill` (540), `#boomSpillContained` (572). Zero callers in `src/`; alert in `sprayerHygieneAlerts` says "Containment has no tool action yet (F-03-08)" and points at `manage_sprayer status`.

**Evidence (`source-verified`):** the record exists, the alert surfaces only if a spill is recorded, but no producer records one and no `manage_sprayer` action contains one. This is a helper/state/notice without a live caller.

**Fix:** either remove the boom-spill seam, or add a `manage_sprayer action=contain_spill` and a producer (e.g. `applySprayWorkOrder` on a drifted/over-rate pass), and make the alert's `enablingTool` point to that action.

**Regression:** positive — a spill records an uncontained alert, `contain` clears it; negative — no spill leaves state unchanged.

## SH-09 [Medium] Status hides notice coverage and storage quantity

**Where:** `src/farmbench/tools/registry/sprayer-hygiene.ts` `case 'status'` (lines ~213-270).

**Evidence (`source-verified`):** `pollinatorNotices` is a count only; per-field notice identity/apiary/expiry is not published. Storage rows publish `{productId, expiryDay, efficacy}` but not `expiryYearIndex` or `quantityL`. An agent cannot verify coverage or remaining stock without re-deriving from earlier responses.

**Fix:** publish `notices: [{id, fieldId, apiaryId, yearIndex, day, validUntilDay}]` and `storage: [{productId, quantityL, expiryYearIndex, expiryDay, efficacy}]` on status.

**Regression:** status output after `notify` and `inventory` includes the new fields and the validity window.

## SH-10 [Low] `sprayChangeoverRefusal` is dead

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#sprayChangeoverRefusal` (line 320). Docstring claims "Single refusal authority for every spray outlet"; only `changeoverReason` is called (`registry-work-orders.ts:2118`).

**Fix:** either route the create gate through `sprayChangeoverRefusal` so the advertised projection is real, or delete the helper and fix the doc.

## SH-11 [Low] Schema gaps for `manage_sprayer`

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts` (`manage_sprayer` entry in `input-schema-fallbacks.json`) vs `registry/sprayer-hygiene.ts` (`stringArgAny(input, 'action', 'verb')`, `input['legal'] !== false`) and `toolArgSchema` (`legal` is not in `BOOLEAN_TOOL_ARGS` → untyped `not: {type:'null'}`).

**Evidence (`source-verified`):** the provider schema projects `action` but not `verb`, while the handler reads `verb`; validation does accept `verb` via `ALL_TOOL_ARG_KEYS`. `legal` is untyped, so a string `"false"` is read as legal (`!== false`).

**Fix:** add `'verb'` to the `manage_sprayer` key list (or rely on the action alias in the description word matching), and add `'legal'` to `BOOLEAN_TOOL_ARGS` (or use `isBooleanArg` in the handler).

## SH-12 [Low] Hygiene invariant gaps

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` (line 2105).

**Evidence (`source-verified`):** checks machine/rinsate/storage caps, machine id uniqueness, residue mode, storage quantity/expiryDay, `contaminationByField` 0..0.2. It does **not** check `notices` length/unique ids, `boomSpills` length/uniqueness, or `contaminationByMachine` value bounds.

**Fix:** add the matching bounds/uniqueness assertions so a corrupted seam fails closed.

## SH-13 [Low] Duplicate registration uses the wrong code

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` returns `ALREADY_CONTAINED` for a duplicate machine id.

**Fix:** return `ALREADY_REGISTERED` (or a dedicated code) and register it in `src/farmbench/tools/tool-codes.ts`, or accept `ALREADY_CONTAINED` as a documented alias.

---

## Implementation status

Implemented and verified on 2026-12-31 from the current tree. Regression suite: `tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` (15 pass, 0 fail) plus touched sprayer unit tests (all pass). Biome check on touched files: 0 errors.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| SH-01 | High | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#noticeApiaryActive`, `#notifyPollinators`, `#pollinatorNoticeActive`, `#pollinatorNoticeDaysRemaining`, `#pollinatorNoticeCoveredOrdinals`, `#bindPollinatorNoticeToOrder`; `src/farmbench/tools/registry/sprayer-hygiene.ts` notify error mapping | Regression suite SH-01 tests: unknown/empty apiary -> `UNKNOWN_APIARY`; notice stops covering after apiary removal; `tests/unit/engine/beekeeper-coordination-readiness.test.ts` pass | `manage_sprayer notify` now requires a real, live apiary id; empty id no longer grants coverage. Error code changes from `UNKNOWN_ID` to `UNKNOWN_APIARY`. |
| SH-02 | High | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#PesticideStorageRecord`, `#inventoryPesticide`, `#storageEfficacyFactor`, `#MAX_SHELF_LIFE_DAYS`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (FEFO consumption + live-lot weighting); `src/farmbench/tools/registry/sprayer-hygiene.ts` inventory action | Regression suite SH-02 tests: missing/unknown/mismatched/over-drawn lot rejections; expired stored lot decays; consumed lot stops penalising fresh stock; duplicate store refuses. `sprayer-storage-shelf-life`, `sprayer-hygiene`, `sprayer-hygiene-caps` pass | `inventory` now requires an owned inventory `lotId`, derives quantity from that lot, does not charge cash again, and bounds shelf life `1..730`. Same-product lots are consumed FEFO by recorded expiry. |
| SH-03 | High | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (sprayer resolution, auto-register, changeover re-check, `SPRAYER_REQUIRED`); `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore` | Regression suite SH-03 tests: omitted sprayer still refuses on bound dirty sprayer with `enablingTool: 'manage_sprayer clean'`; tractor-only booking refuses `SPRAYER_REQUIRED`; `sprayer-unit-resolution` and `spray-treadmill-regression` pass | Spray activation now fails closed without a resolvable spray-capable machine; changeover is checked at activation, not only at booking. |
| SH-04 | High | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#lotSprayResidueRefusal`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#SharedOutletGateOptions`, `#LotConsumptionBlockCode`; call sites in `markets-tool-sell-spot.ts`, `markets.ts`, `market-channels.ts`, `community.ts` (tool + engine), `lender.ts`, `insurance.ts`, `dairy-operations.ts`, `water-rights.ts`, `registry-livestock-sales.ts` | Regression suite SH-04 test: contaminated field lot -> `RESIDUE_REFUSAL`, enabling `manage_sprayer clean`; collateral refused; cleanout clears gate | `RESIDUE_REFUSAL` is now a live lot-consumption/outlet gate. Contaminated field lots are refused across sale, donation, feed/insurance and collateral outlets. |
| SH-05 | Medium | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` (no field roll-up fallback when machine supplied); `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (applying machine id) | Regression suite SH-05 tests: clean machine returns 0/1; `sprayEfficacyForField` reads last order's sprayer machine | Production efficacy reads per-machine contamination; field roll-up is only used when no machine is supplied. |
| SH-06 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (return pre-flagged `state` on downstream rejection) | Regression suite SH-06 test: downstream `LEASE_TERMINATED` leaves violation count unchanged | A rejected spray booking no longer persists advisory label violations. |
| SH-07 | Medium | Verified already fixed in source | `src/farmbench/tools/registry/field-work.ts` drift gate uses `sprayDecisionWeather` (field microclimate), matching label checks and settlement | Existing `tests/unit/w2-spray.test.ts` "booking and advisory drift tolerances agree" and `spray-treadmill-regression` pass (other pre-existing w2 failures unrelated to drift gate) | No code change required. |
| SH-08 | Medium | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` enablingTool; `src/farmbench/tools/registry/sprayer-hygiene.ts` `contain_spill` action; `src/farmbench/engine/crop-operations.ts#applySprayHygiene` producer on over-rate/overlap pass | Regression suite SH-08 test: spill raises alert `manage_sprayer contain_spill`; tool action contains and clears alert; missing spill -> `NOT_FOUND` | Boom-spill seam is live: over-rate/overlap completion records a spill and `manage_sprayer action=contain_spill` resolves it. |
| SH-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/sprayer-hygiene.ts` status action | Regression suite SH-09 test: status returns notice window/apiary and storage quantity/year after notify/inventory | Status now discloses per-notice identity/validity, storage lot quantity/year and boom spills. |
| SH-10 | Low | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` routes through `sprayChangeoverRefusal` | Regression suite SH-03/SH-10 test asserts enablingTool from refusal; source grep confirms call | Changeover refusal projection is now the single authority used by booking. |
| SH-11 | Low | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` `SPRAY_HANDLER_ARG_KEYS.manage_sprayer` (`verb`, `lotId`), `BOOLEAN_TOOL_ARGS` (`legal`) | Regression suite SH-11 test: exported schema has `verb` and `legal.type === 'boolean'` | Provider schema now admits `verb` and types `legal` as boolean. |
| SH-12 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` (notice/boom caps, unique ids, contaminationByMachine bounds) | Regression suite SH-12 tests: duplicate notices and out-of-range per-machine contamination throw | Corrupted notice/boom/per-machine hygiene state now fails invariants. |
| SH-13 | Low | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`; `src/farmbench/tools/tool-codes.ts` (`ALREADY_REGISTERED`, `UNKNOWN_APIARY`, `RESIDUE_REFUSAL`, `SPRAYER_REQUIRED`) | Regression suite SH-13 test: double registration returns `ALREADY_REGISTERED` | Duplicate sprayer registration returns its own code instead of `ALREADY_CONTAINED`. |

### Commands run

- `timeout 180 bun test tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` — 15 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/sprayer-hygiene.test.ts` — 12 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/sprayer-storage-shelf-life.test.ts tests/unit/engine/sprayer-hygiene-caps.test.ts` — 4 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/beekeeper-coordination-readiness.test.ts` — 9 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/pollinator-notice-window.test.ts` — 1 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/spray-treadmill-regression.test.ts` — 9 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/sprayer-registration-kind.test.ts tests/unit/engine/sprayer-unit-resolution.test.ts` — 6 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/v3-w3b-owned-fixes.test.ts -t "sprayer hygiene"` — 2 pass, 0 fail
- `timeout 180 bunx biome check <touched files>` — 0 errors (pre-existing warnings only)
- `timeout 180 lat check` — pre-existing repo errors only; no new broken links in `lat.md/compliance-trade.md` (the listed `PRODUCT_MODE` re-export link is pre-existing)
