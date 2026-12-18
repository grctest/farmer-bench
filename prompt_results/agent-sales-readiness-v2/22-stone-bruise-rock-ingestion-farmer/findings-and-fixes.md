# Findings and fixes

Severity: **Critical** = the lens cannot settle on the default path;
**High** = value is blocked, minted or unreachable; **Medium** = reachable but
wrong, misattributed or unobservable; **Low** = provenance/evidence debt.

Evidence labels: **source-verified** (file/symbol read here),
**runtime-probed** (seed-1 `bun` probe executed here, no test suite),
**committed-artifact** (checked-in artifact read).

---

## F1 (Critical) — Default zoned harvest bypasses all stone/rock settlement

**Where:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`
(zone commits at line 1167; `deGated`/`deZoned` skip at lines 2651–2689) →
`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (harvest case,
lines 1006–1273) → `#settleZonedHarvest` (lines 307–685) →
`src/farmbench/engine/crop-zones.ts#harvestZone` (line 1081). The stone/rock
code lives only in
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
(stone at 911–916/1427, grading at 918–952/1367–1379, rock at 1072–1088), which
the zoned path never calls.

**Chain:** every opening field is zoned (`scenario.ts`, lines 729–750);
`isZoneDEOp('harvest')` is true (`crop-zone-commit.ts`, lines 123–135); the
completion is skipped whenever `deGated && deZoned`.

**Probe (seed 1, potato, zone Z-01):** stone 0 and stone 3 both minted
5,618 units worth 5,191,032c, with 0 cash delta and no machine downtime. The
whole-field probe on the same seed/crop at stone 2 minted 10,194/8,461,020 and
posted −42,000c.

**Impact:** stone dockage, rock repair, downtime, `soilGradingQualityFactor`
and the harvest summary never settle on the farm an agent actually plays.

**Fix:** in `settleZonedHarvest`, apply the same shared terms as
`applyHarvestCompletion` (stone dock on quantity **or** value, soil-grading
factor into `valueFactor`), and settle the rock outcome once per order in
`applyZoneDECommit`'s harvest case. Extract one shared helper in
`crop-completion-harvest.ts` so both paths call a single authority; add a
once-key so zone fan-out cannot double-post the repair.

---

## F2 (High) — The rock-trap mitigation has no writer anywhere

**Where:** `src/farmbench/engine/crop-completion-harvest.ts` lines 1074–1077
reads `effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine.rockTrap?.engaged ?? false`.
No producer exists: `RockTrapState` is declared at
`src/farmbench/engine/state/foundation-seams.ts` line 519 and validated at
`src/farmbench/engine/state/invariants-foundation.ts` lines 369–376, but a grep
of `src` finds no write; no tool schema/registry reads or sets `rockTrap`;
`src/farmbench/catalog/data/equipment.json` has no rock-trap machine or
attachment; `harvest_field`'s schema has no such argument
(`src/farmbench/tools/input-schema-fallbacks.ts`, lines 374–381).

**Probe:** a hand-passed `trapEngaged: true` makes the seed-1 harvest pay 0
instead of −42,000, proving the helper works; no real call can pass it.

**Fix:** add a catalog-backed combine rock-trap option, persist it on
`MachineState.rockTrap.engaged` through `configure_machine` (or a dedicated
action), and surface it in observation and the harvest preflight. Until then,
delete the unreachable parameter or mark it explicitly as a fixture-only seam.

---

## F3 (High) — Stone dockage is charged twice on the whole-field path

**Where:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
multiplies `(1 - stoneDockage)` into the harvested quantity (line 1427) **and**
feeds `stoneLoad` into `soilGradingQualityFactor` (lines 918–952), whose
`stoneQualityFactor` (`src/farmbench/engine/soil-grading.ts`, lines 250–256,
545) uses the same `stoneBruiseDockagePct × sensitivity`.

**Probe (seed 1, potato):** stone 0 → 11,584 units / 10,923,712c; stone 2 →
10,194 / 8,461,020. Ratios 0.88 and 0.7744 = 0.88². At stone 3 the realized
loss is 32.8% versus the documented 18% (0.12 × 1.5).

**Fix:** choose one channel, or partition the published fraction between
quantity and quality and document the split in
`lat.md/enterprise-economics.md`. Add a unit assertion that the combined loss
equals the published dock.

---

## F4 (High) — The sales decision slice is always pruned to nothing

**Where:** `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`
(lines 82–92), `SALES_SLICE_CHAR_BUDGET = 900` (line 48),
`SALES_SLICE_PRUNE_ORDER` (lines 51–69); the only caller is
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` at line
5338 (default budget on).

**Probe (seed 1):** unbounded opening projection = 6,674 chars
(`saleableLots` 2,976, `buyerStanding` 1,279, `elevator` 1,214, `assetSales`
856, `buyerTerms` 275). With the budget the function returns `undefined`, and a
live `get_observation` dispatcher call has no `sales` key.

**Impact:** sale opportunities, grade outcomes and buyer terms with their
`enablingTool`s never reach the agent before a sale.

**Fix:** raise the budget (about 8,000 chars still fits the 12,000-char prompt)
or prune per row rather than deleting whole slices; guarantee `saleableLots`
survives by putting it first in priority or reserving a per-slice floor.

---

## F5 (Medium) — Rock downtime is published nowhere

**Where:** `src/farmbench/engine/crop-completion-harvest.ts` line 1534 writes
`rockIngestionDowntimeDays`; `src/farmbench/engine/harvest.ts` line 182 types it.
Grep finds no reader. `src/farmbench/engine/machinery-system.ts`
(`machineryConditionRepairProjection`, lines 2824–2838) reports generic
downtime but not the cause, and no notice is emitted.

**Fix:** read the field in the machinery observation and emit a
`ROCK_INGESTION_DOWNTIME` notice with machine, days and resume tick.

---

## F6 (Medium) — Documented stone-handling inputs have no caller

**Where:** `src/farmbench/engine/harvest.ts#HarvestLotInput` (`stoneStatePct`
line 117, `diggerTypeId` line 115, `handHarvestHandling` line 113) and
`src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (lines 885–919).
Grep across `src`: the only occurrences are the declarations and the reads; the
three live `harvestToInventory` callers
(`crop-completion-harvest.ts` 1407, `crop-completion.ts` 1591,
`crop-zones.ts` 1394) pass none of them.

**Fix:** pass `stoneStatePct = (field.stoneLoad ?? 0) * 4`, the resolved
`diggerTypeId` and the hand-harvest handling mode from the harvest order into
both helpers, or delete the dead inputs and their docs.

---

## F7 (Medium) — `activate_work_order` rejects the published `workOrderId`

**Where:** `src/farmbench/tools/registry-work-order-activation.ts` line 159
reads `stringArgAny(input, 'id', 'orderId', 'order_id')`. The creation result
and the other scheduler verbs use `workOrderId`
(`src/farmbench/tools/registry/scheduler.ts`, lines 476/522/571; the fallback
schema and `TOOL_ARG_ALIASES` also carry `work_order_id` →
`workOrderId`, `registry-types.ts` line 282).

**Probe (dispatcher, seed 1):** `start_work_order` created `WO-001`, then
`activate_work_order {workOrderId: 'WO-001'}` returned `NOT_FOUND
{id: "", rawCode: "UNKNOWN_ID"}`.

**Fix:** add `'workOrderId', 'work_order_id'` to the `stringArgAny` list at
line 159 (and keep `id`/`orderId`).

---

## F8 (Medium) — Rock ingestion is not gated to a combine or to the rock-bearing machine

**Where:** `src/farmbench/engine/crop-completion-harvest.ts` lines 1072–1088
calls `rockIngestionOutcome` and `applyHarvestDowntime` unconditionally; the
only `isCombine` checks in that function price combine loss
(lines 1013–1031, 1047–1060), not rock.

**Probe (seed 1, corn, stone 2):** the same −25,000c and 8-tick downtime were
posted to `combine_class7`, to `chisel_plow_12ft` (bound as the harvest
machine), and the cash bill to `CONTRACTOR`.

**Fix:** gate on `isCombine`, and on `stoneLoad > stoneCeilingByCrop(cropId)`.

---

## F9 (Medium) — Contractor/co-op harvest bills the farm for the contractor's combine

**Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
lines 963–992 (`machineId: 'CONTRACTOR'`) and
`src/farmbench/engine/coop-system.ts` lines 1005–1019. `postHarvestLedger`
posts `repairs`/`cash` regardless of machine ownership; `applyHarvestDowntime`
matches no machine.

**Probe (seed 1, corn, stone 2, machineId `CONTRACTOR`):** cash −25,000,
`machineFound: false`, no downtime.

**Fix:** skip the farm repair entry for contractor harvests (fold it into the
fee), or model a contractor machine so condition/downtime settle to the
contractor.

---

## F10 (Medium) — Rock damage ignores the published stone ceiling

**Where:** `src/farmbench/engine/crop-completion-harvest.ts` line 1078
(`rockPresent: stoneLoad > 0`) versus
`src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` (lines 358–362) and
the order gate in `src/farmbench/tools/registry-work-orders.ts` (lines 951–963)
that refuses a stone pick at or below the ceiling.

**Probe:** corn at stone 2 pays −25,000c; the ceiling for corn is 1, so at stone
1 the agent is told no pick is warranted and still pays.

**Fix:** use the ceiling in `rockPresent`, or scale damage by
`max(0, stoneLoad − ceiling)`.

---

## F11 (Medium) — Stone-pick mitigation cannot pay back in 365 days

**Where:** `src/farmbench/catalog/data/equipment.json` (`stone_picker`
1,500,000c new / 787,500 used / 33,750 per month; not in `starting_fleet`),
`src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`
(no stone service), `src/farmbench/engine/soil-grading.ts` (NAV value
16,000c/class on F-001 via `scoring.ts` line 610).

**Probe:** `applyFieldOperationCompletion` on a stone-pick order moved F-001
from 2 to 1 and NAV from 22,511,000 to 22,527,000 (+16,000). Two classes pay
32,000c; one month's lease costs 33,750c before fuel and hours.

**Fix:** offer stone picking as a contractor service or a cheaper implement, or
increase the per-class NAV/harvest value so the mitigation can pay inside the
season.

---

## F12 (Medium) — The persona lens that names this prompt prices herd health, not stone

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts`
line 1265: `herdLens('22-stone-bruise-rock-ingestion-farmer', 'herd health +
value', HEALTHY, WEAK, …)`. The committed artifact records delta 418,333c on
seed 3 for that lens. The stone `fieldLens` is
`soil-class-ceiling-stones-farmer` (lines 818–824), and it also changes soil
N/P/K.

**Fix:** give lens 22 a stone/rock arm (or declare the proxy in its `seam`
field), and add a paired stone-vs-clean counterfactual to the committed
artifact.

---

## F13 (Low) — Harvest summaries are not written on the zoned path

**Where:** `upsertHarvestSummary` is called only from
`crop-completion-harvest.ts` line 1707 and `crop-completion.ts` line 1663;
`settleZonedHarvest`/`applyZoneDECommit` never call it. `manage_harvest status`
(`src/farmbench/tools/registry/harvest-logistics.ts`) therefore reports no
grain rows for a default zoned harvest.

**Fix:** write one summary row per order from the zoned settlement (or from an
order-level aggregation).

---

## F14 (Low) — Stone load is static and the opening draw ignores the run seed

**Where:** `src/farmbench/engine/scenario.ts` lines 718–721 use the literal
`'farmbench'` seed for `initialStoneLoadForTexture`; the only writers of
`stoneLoad` are the opening, land auctions (`land-auctions.ts` line 64) and the
two stone-pick decrements (`crop-operations.ts` 2075, `zone-commit.ts` 194).
Nothing ever raises it (tillage, erosion, incoming rock).

**Fix:** either document stone as a static field property or add a tillage/
erosion source and a matching invariant; if openings are meant to vary by seed,
draw on the run seed instead of the literal.

---

## F15 (Low) — The bruise alert promises a downgrade the grade ladder cannot reach

**Where:** `src/farmbench/engine/observe-alerts.ts` lines 1549–1563 raise a
medium `handling_risk` alert for potato/pumpkin on any stone, naming
`process_harvest_lot`. At max stone the potato overlay bruise is
`2 + 12 × 0.5 = 8` (`crop-quality.ts`, lines 899–919) and the lot bruise is
2 or 8 (`crop-completion-harvest.ts`, lines 1265–1274); both grade ceilings
start at 10 (`crop-quality.ts`, lines 977–982; `postharvest.ts`, lines 113–125).

**Fix:** either scale the stone-driven bruise so it can cross 10 (or lower the
cap for process lines), or soften the alert to "risk" without naming a
downgrade that cannot fire.

---

## What works (checked, no defect)

- `stoneBruiseDockagePct`, `stoneDamageProbability`, `stoneQualityFactor` and
  `stoneCeilingByCrop` are pure and match the published numbers
  (source-verified).
- `rockIngestionOutcome` posts a real balanced repair entry plus a seeded extra
  stone bill and condition loss on the whole-field path (runtime-probed).
- `applyHarvestDowntime` blocks machine binding and expires automatically
  (source-verified + probe).
- Stone picking removes exactly one class and raises NAV by 16,000c/class on
  F-001 (runtime-probed).
- Caller-supplied sale prices are rejected and the engine quote settles
  (source-verified; `sell_spot` rejects `priceCents` with `INVALID_SALE`).
