# Findings and fixes — `skid_loader_blade`

Ranking: **Critical** = core-loop blocker/state corruption/harness crash/money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. All findings are `source-verified`.

**Totals:** 0 Critical, 2 High, 4 Medium, 1 Low (7 findings, IDs `SLBLADE-001`–`SLBLADE-007`). No source-verified harness crash, state corruption or money mint was found; the two High findings are economically exploitable / materially misleading.

## SLBLADE-001 — High — Advertised 5 L/h from the loader 70 L tank is inert for this attachment

Catalog row `skid_loader_blade` publishes `fuel_l_per_hour: null` and `fuel_capacity_l: null` (`catalog/data/equipment.json:466-491`). `buy_machine` only mints a tank when `equipment.kind === 'irrigation'` (`tools/registry/machinery.ts:1231-1239`), and `lease_machine` likewise (`tools/registry/machinery.ts:1879+`), so a bought/leased `skid_loader_blade` has no `fuelTankL`. `engine/machinery-system.ts#workOrderFuelBurnL:654-693` returns 0 when the catalog row has both fields null and no tank stamp; `engine/scheduler/index.ts#postWorkOrderCosts:1671-1752` therefore posts no `fuel` debit on a construct order bound to this attachment. The loader's `5 L/h`/`70 L` literals at `equipment.json:422,436` are never instantiated for this entity.

**Exact fix:** In `tools/registry/machinery.ts#buy_machine` and `#lease_machine`, stamp `fuelCapacityL`/`fuelTankL`/`winterDiesel` for `kind === "loader"` from `engine/machinery.ts#defaultFuelCapacityL("loader")` (70 L) and a burn rate from catalog or `FALLBACK_BURN_L_PER_H.loader` (5 L/h); remove the early-zero branch in `engine/machinery-system.ts#workOrderFuelBurnL` for loader-family rows, and add a shared-power-unit tank model if the attachment is meant to draw from the base loader instead of its own tank.

**Positive regression:** Buy `skid_loader_blade`, bind a construct order, advance a work day: `machine.fuelTankL` falls by `hours x 5 x (1+uplift)` and a balanced `fuel`/`inventory` or `fuel`/`cash` posting appears.

**Negative regression:** A null/null/no-tank implement (e.g. a pull-type tool) still burns 0 L and posts no fuel cost; an empty tank still yields `FUEL_EMPTY` at `machineCapabilityVerdict`.

## SLBLADE-002 — High — Construct condition gain is caller-controlled, bypassing the published 10%

`tools/registry-work-orders.ts#createOperationWorkOrder:253-260` stores `numberArg(input, "conditionGain", 0)` verbatim whenever positive and finite; `engine/crop-operations.ts#applyFieldOperationCompletion:1211-1219` uses `effectData.conditionGain ?? CONSTRUCT_CONDITION_GAIN_PCT` (10, `engine/infrastructure-assets.ts:46`), and `#applyStructureConstruction:840-852` only clamps to 0..100. A caller can therefore restore a structure by up to 100 points for one construct job.

**Exact fix:** In `tools/registry-work-orders.ts#createOperationWorkOrder`, ignore/echo caller `conditionGain` and always set `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` (or clamp with `Math.min(10, ...)` and report `ignoredArgs`).

**Positive regression:** A default construct work order on a 60% structure completes at 70% with one `STRUCTURE_CONSTRUCTED` notice.

**Negative regression:** An order requesting `conditionGain: 100` is refused or clamped to 10; no single job lifts condition >10 points.

## SLBLADE-003 — Medium — Attachment is catalog-distinct but work-order-interchangeable

`skid_loader_blade` is a distinct catalog machine, but `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:738-766` only asks whether the bound machine or attachment `capabilities` include `construct`. Any construct-capable unit (base `skid_loader`, `tmr_mixer`, another attachment) satisfies the same job. `working_width_m: 2.1` only sizes order throughput (`tools/registry-work-orders.ts:600-670`); no `requiredAttachmentId` gate maps this grading and snow removal attachment to a distinct job class.

**Exact fix:** Add an optional `effectData.requiredAttachmentId`/`attachmentKind` to `construct_structure` effects and enforce it in `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` with an `IMPLEMENT_INCOMPATIBLE` verdict naming `configure_machine`/`buy_machine`; publish the mapping from catalog rows.

**Positive regression:** A construct job marked for `skid_loader_blade` binds only that attachment and refuses a bare loader.

**Negative regression:** A job with no attachment requirement still accepts any construct-capable machine (legacy neutral path).

## SLBLADE-004 — Medium — configure_machine skips capability refusal without an operation or live order

`tools/registry/machinery-configure.ts#configureMachineToolEntry:83-87` derives `operationArg` from an explicit argument or a live bound order; `engine/machinery.ts#checkMachineConfigure:744-755` only compares `implementCapabilities` when `operation !== undefined`. Yard-only pre-binding of a construct-only attachment to a mismatched job succeeds; refusal happens later at activation.

**Exact fix:** Require `operation` for attachment binds whose catalog row has a single capability, or validate all catalog capabilities against the order in `configure_machine` and return `IMPLEMENT_INCOMPATIBLE` immediately.

**Positive regression:** `configure_machine {machineId, attachmentId:"skid_loader_blade", operation:"till"}` -> IMPLEMENT_INCOMPATIBLE.

**Negative regression:** The same call with `operation:"construct"` returns OK with `switchHours: 0.5`, `switchKm: 4`.

## SLBLADE-005 — Medium — lease_machine honours a caller-supplied machineId

`tools/registry/machinery.ts#lease_machine:1740-1742` uses `requestedMachineId || nextMachineId(...)`, unlike `buy_machine:909-915` which ignores and echoes the caller id. A caller can choose the asset id of a leased attachment (it still pays the published lease).

**Exact fix:** Mirror `buy_machine`: always use `nextMachineId`, and echo caller `machineId` in `ignoredArgs` in `tools/registry/machinery.ts#lease_machine`.

**Positive regression:** Leasing `skid_loader_blade` issues an engine-derived `M-N` id and never reuses an issued id.

**Negative regression:** A caller `machineId:"M-1"` is ignored, disclosed in `ignoredArgs`, and cannot collide with an existing machine.

## SLBLADE-006 — Medium — Cold-start refusal cannot fire for this attachment

`engine/scheduler/machine-capability.ts#machineCapabilityVerdict:226-244` only returns `COLD_START_REFUSED` when `machine.winterDiesel === false`; the buy/lease handlers never stamp `winterDiesel` for loader-family rows, and `get_machinery_status` reports `coldStartRiskPct: null` when there is no tank (`tools/registry/machinery.ts:774-780`). Only cold-soak condition loss applies (`engine/machinery-system.ts#applyMachineColdExposure:1637-1646` uses `sprayerWaterFreezeRisk`).

**Exact fix:** Stamp `winterDiesel: false` on loader-family acquisitions (or gate on `winterExposureEligible` plus a published start-risk policy) in `tools/registry/machinery.ts#buy_machine` / `#lease_machine`, and expose the risk in status.

**Positive regression:** A summer-diesel attachment on a freezing day returns `COLD_START_REFUSED` with `enablingTool: refuel`.

**Negative regression:** A laid-up or winter-diesel attachment is not refused, and cold-soak remains idempotent per day.

## SLBLADE-007 — Low — Working width is a capacity scalar, not an entity-specific production curve

The published `2.1 m` width (`catalog/data/equipment.json:466-491`) is read only by `tools/registry-work-orders.ts#createOperationWorkOrder` / activation capacity math (:600-670, :1461-1462); there is no bucket/blade/fork-specific rate, quality or output variable in settlement.

**Exact fix:** If the dimensions are intended to be consequential, add an `operationRate`-style catalog field consumed in `engine/scheduler/index.ts#postWorkOrderCosts` / completion, or document them as descriptive metadata in `lat.md/machinery-labor.md`.

**Positive regression:** Two construct jobs bound to different-width attachments differ in a priced throughput variable.

**Negative regression:** Legacy jobs with no width row keep the published 6 m / 6 kph fallback.
