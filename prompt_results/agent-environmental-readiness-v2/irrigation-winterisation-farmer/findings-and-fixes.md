# Findings and fixes — irrigation-winterisation farmer

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/50-irrigation-winterisation-farmer.md`.
Method: source reading plus a fixed-seed runtime probe
(`probes/probe-winterisation.seed1.ts` → `probes/probe-winterisation.seed1.out`, seed `1`).
No live model provider was called.

Severity: **Critical** = breaks the loop or corrupts the economics; **High** = makes a
documented mechanic unreachable or misreports a result; **Medium** = calibration or
observability defect; **Low** = polish.

| ID | Severity | One-line finding |
|---|---|---|
| F-01 | High | The `irrigation-winterisation-farmer` profit lens is a 1-day soil-fertility transform; it never touches `winterisedYearIndex`/`burstUntilDay` |
| F-02 | Medium | Machine-activated `winterise_irrigation` drops `context`, posts 6,000 c before the capability check, then strands the order paused on an incapable machine |
| F-03 | Medium | `servicePivot` on a home-yard dryland field manufactures `pivotUniformityPct` and the burst liability its own guard comment says it prevents |
| F-04 | Medium | `get_observation` `infrastructure.winterisation.dueCount` is ungated by `hasIrrigationSystem` → counts dryland fields after day 280 |
| F-05 | Medium | `manage_water_ops` closed schema omits the camelCase `fieldId`/`machineId` keys; the winterisation unit test is red (4/5) |
| F-06 | Low | Immediate `winterise_irrigation` response reports `status: "proposed"` while the persisted work order is `complete` |
| F-07 | Low | `lat.md` tool catalogue does not list `winterise_irrigation`, `get_winterisation_status` or `repair_burst_pipe` |
| F-08 | Low | `src/farmbench/engine/weather.ts#weatherYearFor` is exported but has zero references in `src/`, `tests/` or `scripts/` |

Resolved since the matching audit (verified in this pass): `servicePivot` no longer claims to
winterise and points at `winterise_irrigation`; the dedicated priced close-out exists and
settles 6,000 c once per crop year; the Night burst is deterministic and prints `burstUntilDay`
as a typed number; `buy_water_right` + `winterise_irrigation` + burst + `repair_burst_pipe`
works end-to-end on the dispatcher.

---

## F-01 (High) — profit lens does not price winterisation

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (the
`soilLens('irrigation-winterisation-farmer', 'soil.waterMm + N', FERTILE, DEPLETED,
['winterised','burst'])` entry, lines 1072–1078); `soilLens`/`soilTransform` (lines 432–445);
`FERTILE`/`DEPLETED` (lines 751–766); `src/farmbench/runner/scenario-library.ts#runLensCounterfactual`
(`days ?? spec.horizonDays ?? 1`).

**What is wrong.** The lens titled for this prompt applies a soil N/P/K transform. Its arms are
named `winterised`/`burst` but neither sets `winterisedYearIndex` nor `burstUntilDay`, and the
seam claims `soil.waterMm + N` while `FERTILE`/`DEPLETED` never touch `waterMm`. Because
`soilLens` sets no `horizonDays`, `runLensCounterfactual` runs **1 day** with no winterise step.
`runtime-probed` on seed 1: both arms have `soil.waterMm = 140`; neither touches winterisation;
`navDeltaCents = 131,788` and `pass: true` come from soil fertility value, not winterisation.

**Fix.**
1. Replace the entry with a dedicated paired winterisation transform:
   - careful arm: on an irrigated field set `winterisedYearIndex: 0, winterisedDay: 270`
     and post the 6,000 c `utilities`/`cash` ledger entry;
   - control arm: set `burstUntilDay: 306, burstCostPosted: true` and post the 65,000 c
     `repairs`/`cash` ledger entry;
   - add `horizonDays: 365`.
2. If the soil lens is still wanted, register it under a distinct id (e.g.
   `soil-fertility-farmer`) rather than reusing the winterisation prompt id.
3. Regression: the careful arm has `winterisedYearIndex` set and the control arm has
   `burstUntilDay` set; `deltaCents >= 59,000` (6,000 c close-out vs 65,000 c burst).

**Evidence class:** `runtime-probed` (lens run) + `source-verified`.

---

## F-02 (Medium) — machine-activated close-out charges then strands the order

**Where:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
(charge at ~2695–2722, `maybeActivateCropWorkOrder(input, undefined, paid, ...)` at line 2735);
`src/farmbench/tools/registry/field-work.ts` (`winterise_irrigation` invoke drops `context`,
line 483); `src/farmbench/tools/registry/water-operations.ts` (`case 'winterise'` drops context).

**What is wrong.** The 6,000 c ledger entry posts before activation, and activation receives
`context === undefined`, so `catalog?.equipment` is undefined and
`machineCapabilityVerdict` is skipped at activation
(`registry-work-order-activation.ts:999`). Passing the starting tractor
(`row_crop_tractor_150`, which lacks `winterise_irrigation`) returns `code: OK`, order
`status: active`, and `cashDelta: 6000`. On the next Night the scheduler pauses it:
`pausedReason: "IMPLEMENT_INCOMPATIBLE:machine lacks winterise_irrigation capability"`; the
field stays unwinterised, and a retry returns `ALREADY_CONTAINED` (`ALREADY_BOOKED`) with no
refund. Only the catalog `irrigation_pivot`
(`src/farmbench/catalog/data/equipment.json:545`, 12,000,000 c) carries the capability.

**Fix.**
1. Thread `context` into `createWinteriseIrrigationWorkOrder(state, args, context)` from both
   call sites (`field-work.ts:483` and `water-operations.ts:256`) and forward it to
   `maybeActivateCropWorkOrder(input, context, paid, ...)`.
2. Move the `postLedgerEntry` call to **after** the activation/capability decision; on
   `IMPLEMENT_INCOMPATIBLE` / `NO_CAPABLE_EQUIPMENT`, return refusal with `cashDelta === 0`.
3. Or explicitly delete the partially-created order and reverse the ledger entry.

**Regression:** (positive) no-machine `winterise_irrigation` charges 6,000 c and stamps;
(negative) tractor activation returns `IMPLEMENT_INCOMPATIBLE`, `cashDelta === 0`, no live
winterise order.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-03 (Medium) — `servicePivot` manufactures a system on a home-yard dryland field

**Where:** `src/farmbench/engine/water-operations.ts#servicePivot` (lines 693–702).

**What is wrong.** The guard is
`hasIrrigationSystem(...) || (field.parcelFeatures !== undefined &&
parcelSupportsIrrigation(field.parcelFeatures))`. `parcelSupportsIrrigation` returns true for
`home_yard`, so the default dryland `F-001` passes, is charged 6,000 c, and receives
`pivotUniformityPct = 95`. `hasIrrigationSystem` then returns `true` and the field acquires the
day-280 deadline and the 65,000 c burst liability. The comment above the guard says the check
exists to prevent exactly this. `runtime-probed`: before `hasSystem false` → after `hasSystem
true`, `pivot 95`.

**Fix.** Drop the `parcelSupportsIrrigation` OR term (or require a persisted water right/well),
leaving the `hasIrrigationSystem` check the comment describes. If a home-yard farmstead well is
a valid system, it should be created by `ensureFieldWater`/`buy_water_right` rather than by a
pivot service.

**Regression:** (negative) `manage_water_ops action:pivot` on dryland `F-001` returns
`NO_IRRIGATION_SYSTEM` and leaves `pivotUniformityPct` undefined; (positive) after
`buy_water_right` it succeeds.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-04 (Medium) — observation `dueCount` ignores `hasIrrigationSystem`

**Where:** `src/farmbench/engine/observe-views.ts#projectInfrastructureView` lines 4230–4245
(`dueCount: state.fields.filter((field) => winterisationStatus(...).overdue).length`).

**What is wrong.** The per-field alert and `get_winterisation_status` both gate on
`hasIrrigationSystem`, but the observation aggregate does not. On seed 1 day 281 with no water
right, `get_observation.infrastructure.winterisation.dueCount === 1` while
`get_winterisation_status.fields === []`.

**Fix.** Wrap the `dueCount` predicate with the same `hasIrrigationSystem({ water, fieldId,
...(pivotUniformityPct) })` gate used in `observe-alerts.ts:1508` and
`tools/registry/infrastructure.ts:640`.

**Regression:** seed 1, day 281, no water right → `dueCount === 0`; after `buy_water_right` →
`dueCount === 1`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-05 (Medium) — `manage_water_ops` closed schema omits camelCase keys

**Where:** `src/farmbench/tools/registry/water-operations.ts#waterOpsInputSchema`
(lines 45–55); `src/farmbench/tools/input-schema-fallbacks.ts` (`manage_water_ops` entry,
line 794); test `tests/unit/water-fixes-winterisation.test.ts:127`.
`schemaWithExtraArgs('manage_water_ops', 'water', ...)` exposes only `field_id` / `machine_id`;
the builder adds `action` and `verb`, so `fieldId` and `machineId` are absent from
`inputSchema.properties`. Runtime `stringArgAny` accepts both forms, so this is a red unit test
plus a schema/description mismatch, not a hard runtime rejection.

**Fix.** Add the camelCase keys explicitly to `waterOpsInputSchema.properties`:
`fieldId`, `field_id`, `machineId`, `machine_id`, `operator`, `operator_id`, `herdId`,
`herd_id`, `mode`, `targetDay`, `target_day`, `forecastMinC`, `forecast_min_c`.

**Regression:** the existing test `the closed schema advertises the winterise action and its
args` passes; assert both key sets are present.

**Evidence class:** `runtime-probed` (schema inspected) + `source-verified`.

---

## F-06 (Low) — immediate close-out returns a `proposed` status for a completed job

**Where:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
(immediate path ~2745–2775); the response is built from `paid.data` (the created `proposed`
order) while the persisted order is replaced with `completedOrder`.

**What is wrong.** Response `data.status === "proposed"` and `data.completed === true`, while
`state.workOrders[0] === { status: 'complete', progressPct: 100 }`. Agent-facing inconsistency.

**Fix.** Build the response `data` from `completedOrder` (or set `status: 'complete'` and
`progressPct: 100` in the returned payload).

**Evidence class:** `runtime-probed`.

---

## F-07 (Low) — `lat.md` tool catalogue drift

**Where:** `lat.md/tool-catalog.md` / `lat.md/tool-domains.md` (water group); new tools are
registered in `src/farmbench/tools/registry/field-work.ts:471`
(`winterise_irrigation`), `src/farmbench/tools/registry/infrastructure.ts:624`
(`get_winterisation_status`) and `:684` (`repair_burst_pipe`) but are not named in the
catalogue; `lat.md/land-water.md` mentions `repair_burst_pipe` and the engine symbols but not
the `winterise_irrigation` tool.

**Fix.** Add the three tools to the water/infrastructure tool group listing in
`lat.md/tool-catalog.md` and the `winterise_irrigation` action to the
`lat.md/land-water.md#Irrigation hazards and frost` / `#Water operations` prose.

**Evidence class:** `doc-verified` + `source-verified`.

---

## F-08 (Low) — `weatherYearFor` has zero callers

**Where:** `src/farmbench/engine/weather.ts#weatherYearFor` (line 1782). Counted across `src/`,
`tests/` and `scripts/`: 1 occurrence (the declaration). Its sibling `weatherYear(seed)` is
also a full-year builder; `weatherYearFor` adds climate/catalog awareness but is never wired.

**Fix.** Either use `weatherYearFor` in a climate-aware caller (e.g. the year-path callers of
`weatherYear`), or remove it to avoid a dead exported API (the tree has a
`scripts/check-unused-exports.ts` gate). This was also the single zero-caller anchor in the
prior pass.

**Evidence class:** `source-verified` (identifier count).

---

## Cross-cutting evidence

- `probes/probe-winterisation.seed1.ts` / `probes/probe-winterisation.seed1.out` (seed 1).
- `tests/unit/water-fixes-winterisation.test.ts`: 4 pass, 1 fail (F-05).
- `lat.md/land-water.md` (Irrigation hazards and frost), `lat.md/weather.md` (field weather /
  per-field settlement), `lat.md/machinery-labor.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-catalog.md` (all `doc-verified`).


---

## Implementation status

All eight findings were implemented at the root cause and verified with targeted checks.
No guard, test or schema was weakened.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#winterisationLens` (replaces the `soilLens('irrigation-winterisation-farmer', …)` entry; sets `winterisedYearIndex`/`winterisedDay` + 6,000 c `utilities`/`cash` on the careful arm, `burstUntilDay`/`burstCostPosted` + once-keyed 65,000 c `repairs`/`cash` on the control arm; `horizonDays: 365`) | `tests/unit/water-fixes-winterisation.test.ts` (`the lens prices the winterised vs burst ledger difference`: stamps set, `computeNav` delta = 59,000 c); `runLensCounterfactual('irrigation-winterisation-farmer', '1', 2)` → `deltaCents: 59000`, `pass: true` |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (accepts `context`; capability activation runs before any ledger post; refused proposals are dropped); `src/farmbench/tools/registry/field-work.ts` and `src/farmbench/tools/registry/water-operations.ts` (thread `context`) | `tests/unit/water-fixes-winterisation.test.ts` (`a machine without the capability is refused before any fee posts`: `IMPLEMENT_INCOMPATIBLE`, cashDelta 0, no ledger posting, no winterise order) |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/water-operations.ts#servicePivot` (removed the `parcelSupportsIrrigation` OR term; `hasIrrigationSystem` is the sole gate) | `tests/unit/water-fixes-winterisation.test.ts` (`servicePivot refuses a dryland field even with a home_yard parcel feature` → `NO_IRRIGATION_SYSTEM`, `pivotUniformityPct` undefined); `tests/unit/engine/enh-slice-10b.test.ts` (parcel-feature test updated to the corrected contract) |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (`dueCount` now gated by `hasIrrigationSystem`) | `tests/unit/water-fixes-winterisation.test.ts` (`observation dueCount ignores dryland fields past the deadline` → 0 dryland / 1 with `WR-F-001`) |
| F-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/water-operations.ts#waterOpsInputSchema` (explicit camelCase + snake_case keys); `src/farmbench/tools/registry.ts#canonicalArgKeys`/`canonicalizeProviderSchema` (declared aliases are preserved; generated schemas still collapse) | `tests/unit/water-fixes-winterisation.test.ts` (5/5, incl. `the closed schema advertises the winterise action and its args`); `tests/vra-schema.test.ts` (9/9); `tests/unit/tools/schema-surface.test.ts` (3/3) |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (immediate response built with `status: 'complete'`, `progressPct: 100`) | `tests/unit/water-fixes-winterisation.test.ts` (`the immediate response reports the persisted completed order`) |
| F-07 | Low | Implemented and verified | `lat.md/tool-catalog.md` (water group lists `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`); `lat.md/land-water.md#Irrigation hazards and frost` (names the close-out and repair tools) | Source/doc check: all three tool names and registry anchors resolved |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` (removed zero-caller `weatherYearFor`); `lat.md/precision-agronomy.md` (re-pointed its reference to `weatherForRunDay`) | `rg -n "weatherYearFor" src tests scripts lat.md --glob '!lat.md/.cache/**'` → 0 hits |

### Intentional golden delta

`docs/reference/scripted-year-baseline.json` still records the old 1-day soil-transform result for
`irrigation-winterisation-farmer` (seed 3, `deltaCents: 142479` plus its old careful/control
hashes). The lens was intentionally replaced with the 365-day winterisation close-out pair
(6,000 c vs 65,000 c; expected delta ≥ 59,000 c), so those recorded values are stale. Per the
operator directive the golden artifact was **not** regenerated; this note records the intentional
value change.
