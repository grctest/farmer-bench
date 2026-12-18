# Findings and fixes — pivot × water-right × field seam

Re-derived source-first from current files on 2026-12-18. Prior report (`04d291f4c`) treated as a historical lead only; all current findings are **source-verified**. No runtime probe was performed.

## Severity ranking

| ID | Severity | Title | Status |
|---|---|---|---|
| SEAM-01 | Medium | Feasibility gate commits normalized water state at order time | Open [source-verified] |
| SEAM-02 | Medium | Irrigation settlement does not re-check the right's permitted acreage | Open [source-verified] |
| SEAM-03 | Medium | Serviced pivot has no NAV value | Open [source-verified] |
| WF-01 | Low | `buy_water_right` `acres` argument is validated then ignored | Open [source-verified] |

No Critical or High finding was established. Technical support is **Partially functional**; economic viability is **Not verifiable** (no authorized fixed-seed run).

---

## SEAM-01 — Medium [source-verified] — feasibility gate commits normalized water state

- **Where:** `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (718-859) calls `#ensureFieldWater` (257-293), which runs `#normalizeWater` (196-213) and lazily creates a default right/well (`#defaultRight`, `#defaultWell`) when the parcel has a pivot or a home-yard well. The success path returns `water` (852). The single shared caller `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` commits it at line 129: `state: { ...escalatedState, water: feasibility.water }`.
- **Why:** a feasibility check is advertised as a gate ("Checks an irrigation request … before scheduling"), yet its returned water is persisted when an order is merely *created* — before any pass completes. The committed object can include a new default right/well (free of cash) and the once-per-year `usedMl` reset. This is hidden state written by a check, and a subsequently cancelled order leaves the right behind; the free default right is then counted once in `scoring.ts#waterRightCapitalCents`. (On rejection the gate already returns the untouched `state` at gates.ts:76-78 — the prior report's "rejected order leaves state" wording is not current.)
- **Exact fix:** split the pure check from the state-writing resolver. Add `resolveFieldWater(water, field, yearIndex, parcelFeatures, day, { create: boolean })` in `water-rights.ts`: with `create: false` it returns the current right/well (or `undefined`) and never calls `defaultRight`/`defaultWell` or commits `normalizeWater`; `checkIrrigationFeasibility` uses `create: false`. Move lazy right/well creation into `applyIrrigateCompletion` — the only settlement writer — using `create: true`. In `assertIrrigationOrderGates`, stop assigning `water: feasibility.water` (return `created`/`state` unchanged on success apart from setback-violation bookkeeping). Keep the same typed code set so rejection codes and `WATER_REJECTION_SENTENCES` stay in parity.
- **Positive regression:** on a fresh `F-001` (home-yard, `state.water === undefined`), scheduling/queuing an irrigation order leaves `state.water` byte-identical (no `WR-F-001`, no `WELL-F-001`, no `lastIrrigationYearIndex` stamp); the blocked observation still reports `NO_WATER_RIGHT` with `enablingTool: buy_water_right`.
- **Negative regression:** a completed pass on a field with a pivot but no explicit right still creates the right and well exactly once inside `applyIrrigateCompletion`, consumes the correct `usedMl`, and posts energy cash once; a second completion does not duplicate the right/event.

## SEAM-02 — Medium [source-verified] — settlement does not re-check the right's acreage

- **Where:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (1726-2090) resolves the right at 1761-1796 and computes `remainingRightMm` / `remainingCapacityMm` / `appliedMm` using `order.acres` (1797-1817), but never re-runs the acreage test. Order-time `#checkIrrigationFeasibility` enforces `input.acres > right.acres + 1e-9 → WATER_RIGHT_ACREAGE_EXCEEDED` (797-808).
- **Why:** a queued/proposed pass can settle after the right or field acres change; the legal-acreage compliance gate exists only at scheduling, not at the moment water and energy cash are written. Volume stays within the annual ML cap (clamp at 1814-1817), but the pass can cover more acres than the right permits.
- **Exact fix:** inside `applyIrrigateCompletion`, immediately after `const { right, well } = resolved;` (1796), add: `if (order.acres > right.acres + 1e-9) { return failIrrigationOrder(withNotice(state, acreageNotice('WATER_RIGHT_ACREAGE_EXCEEDED', order, right.acres)), order, 'WATER_RIGHT_ACREAGE_EXCEEDED'); }` using a `uniqueNoticeId` key and `enablingTool: 'buy_water_right'`, before any soil/ledger/`usedMl` mutation. Keep the message and code identical to the order-time branch so every outlet enforces the same gate.
- **Positive regression:** shrink or re-acquire the right so `right.acres < order.acres` between scheduling and completion; completion refuses with `WATER_RIGHT_ACREAGE_EXCEEDED`, leaves `field.soil.waterMm`, `right.usedMl`, `irrigationEvents` and `finance.cashCents` unchanged, and emits the enabling-tool notice once.
- **Negative regression:** when `order.acres <= right.acres`, settlement proceeds unchanged with the correct `usedMl`, zone rows and single energy posting.

## SEAM-03 — Medium [source-verified] — the serviced pivot has no NAV value

- **Where:** `src/farmbench/engine/water-operations.ts#servicePivot` (662-724) debits 6,000c (`PIVOT_SERVICE_COST_CENTS`) via `pay()` and sets `field.pivotUniformityPct`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents` (390-403) / `#computeNav` (818, 906, 965) value held rights at `WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000` but contain no term for `pivotUniformityPct` or the service outlay.
- **Why:** servicing a real asset lowers cash and raises no asset, so net worth falls for an improvement that raises the delivered-depth factor — a material agent-friction/economic signal defect. The right itself is already counted once; only the pivot capital is missing.
- **Exact fix:** add a persisted pivot-improvement basis on the field (e.g. `field.pivotImprovementValueCents`, credited `costCents × condition` at `servicePivot`, reset on fire/replacement) and value it once in a `pivot` NAV bucket inside `computeNav`/`NavBreakdown`, amortised over a published service life; add the bucket to both holding and liquidation marks and to `get_nav_breakdown`. Do not double-count: the right's per-acre residual and the pivot improvement are distinct assets.
- **Positive regression:** after one `manage_water_ops action:pivot` on a serviced field, NAV is unchanged net of documented amortisation (cash −6,000, pivot asset +6,000 or the published amortised amount); delivered-depth factor reaches 1 at ≥85% uniformity.
- **Negative regression:** a second service at 100% returns `ALREADY_CONTAINED`, posts no cash and does not change NAV or the pivot asset value.

## WF-01 — Low [source-verified] — no-op `acres` argument on water tools

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` `buy_water_right` (324-372) reads `acres` at 339-346 (validating `0 < acres <= field.acres`) then lists it in `ignoredArgs` at 362; the right's `acres` is set from `field.acres` in `water-rights.ts#acquireWaterRight` (325-333) and `#defaultRight`.
- **Why:** schema/docs advertise an `acres` control that cannot change the right or its price — localized schema drift; the argument is echoed in `ignoredArgs`, so it is at least disclosed.
- **Exact fix:** either drop `acres` from the `buy_water_right` description and the generated/alias schema (`src/farmbench/tools/input-schema-fallbacks.ts`, `REQUIRED_TOOL_ARGS` in `tools/registry.ts` — note `buy_water_right` does not currently require it), or make it authoritative: pass the validated `acres` into `acquireWaterRight` and price on that acreage, removing the `ignoredArgs` entry. Keep the provider schema and handler in parity either way.
- **Positive regression:** a caller supplying `acres: 20` on a 40-acre field either receives a 20-acre right priced on 20 acres (authoritative fix) or an explicit `UNKNOWN_ARG`/removed schema key (schema-removal fix) — no silent acceptance.
- **Negative regression:** `acres > field.acres` is refused with `VALIDATION_ERROR` and no cash moves.

---

## Resolved since prior audit

Cross-checked against current source; these are **not** re-reported as open:

- **SF-01 (failed-pass visibility):** typed feasibility codes (`NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`) are present in `water-rights.ts#checkIrrigationFeasibility`; `observe-alerts.ts#WATER_REJECTION_SENTENCES` + `#waterRejectionEnablingTool` map every code to prose and an enabling tool; `water-operations.ts#applyReplantFieldCompletion` (844) is the live failed-pass/failed-stand completion path via `#replantFieldWorkOrderAlias`.
- **SF-02 (setback producer):** `water-rights.ts#fieldSetbackDistancesFromFeatures` (1503) produces setback distances; `community.ts#waterSetbackGate` (916) consumes them; live callers in `tools/registry/water.ts:612` and `tools/registry/community.ts:1961`. `fieldWaterSetbackCheck` remains the field-level gate and `assertIrrigationOrderGates` applies it.
- **SF-03 (budget view drift):** `water-rights.ts#fieldWaterBudgetView` (2173-2257) is a pure advisory reader with exactly one call site, `tools/registry/observability.ts:635` on `get_field_status` (phase `*`). It publishes `basis`/`settlementInput` conventions through the observation layer and never writes state.
- **Prior line numbers were stale** (`applyIrrigateCompletion` was cited at 1649, now 1726; `checkIrrigationFeasibility` at 646-785, now 718-859; `fieldWaterBudgetView` at 2091, now 2173). All symbols were re-located by name, not by prior line number.
