# Findings and fixes

Re-derived 2026-12-29 from the current tree for `prompts/scenario-prompts/63-tile-drainage-farmer.md`.
Evidence classes: **source-verified** unless marked otherwise; no runtime probe was run.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint) ·
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) ·
**Low** (localized schema/doc/helper drift).

## Ranked findings

### TD-02 — High — tile-reopened trafficability never reaches the planting/booking gates

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry-work-order-planting.ts` (`plant_field`, `soilTrafficBlock`
  at ~921 and ~1901); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  (passes `isTrafficable(field.soil) || trafficOverride` at ~1100); `src/farmbench/engine/work-windows.ts#assessWorkWindow`
  (`enablingTool: 'install_tile'` for a trafficability block).
- **Observed:** `agronomy.ts` sets `field.trafficable = isTrafficable(soil) || tileReopensField(...)`.
  `tileReopensField` accepts water up to 0.95 of available water capacity, while
  `soilTrafficabilityReason` only calls a soil trafficable below 0.85 (and WFPS < 0.75). In that
  0.85–0.95 band a tiled field is `field.trafficable === true` but the booking gates re-derive
  raw-soil `'saturated'` and return `FIELD_NOT_TRAFFICABLE` / `WORK_WINDOW_CLOSED` with
  `reason: TRAFFICABILITY`. The scheduler pause/resume and direct harvest accept the same field,
  so the gates disagree.
- **Why it matters:** the persona's whole edge is working tiled fields earlier; the one gate
  that matters most for the early season (planting) refuses the reopened field. It also makes
  `get_field_status` self-contradictory (`trafficable: true`, `trafficabilityReason: 'saturated'`).
- **Fix:** expose a single `fieldTrafficable(state, field)` helper (or have the gates read
  `field.trafficable` directly) in `createOperationWorkOrder` and the two `plant_field` sites;
  thread `field.trafficable` into `workWindowGateForOrder`. When a trafficability block remains
  on an already-tiled field, do not tell the agent to call `install_tile`; emit
  `manage_water_ops action:unblock` / `repair_tile` / `end_day` as applicable.
- **Regression scenario (positive):** tile a field, set soil water to WP + 0.90×span (so
  `tileReopensField` is true and raw PAW fraction is 0.90); `field.trafficable` is true; the
  `plant_field` and `start_work_order operation=plant` calls are accepted.
- **Regression scenario (negative):** an untiled field at the same water is still refused
  `FIELD_NOT_TRAFFICABLE`; a frozen field (<2 °C) is refused even when tiled.

### TD-03 — High — two public tile-install paths charge 3–8× different prices

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/field-work.ts` (`install_tile` → `tileInstallationCostCents(acres, system)`
  with `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95_000`);
  `src/farmbench/tools/registry/machinery/hire-contractor.ts#tilingRatePerAcre`
  (`BASE_RATE_CENTS.tiling = 12_000`, `src/farmbench/engine/contractor-capacity.ts`);
  `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect`.
- **Observed:** `hire_contractor service='tiling'` builds the same `DEFAULT_TILE_SYSTEM` via
  `installTile` but charges `contractorRate(12_000, remaining)` (12,000–30,000 c/ac), while
  `install_tile` charges 95,000 c/ac. The contractor path also passes `wetSpotFraction: 0`
  and `waterwayFraction: 0` when no drainage exists, and never sets `installYearIndex`, so it
  installs a strictly different (and cheaper) asset. The `costCents` returned by
  `contractorTileInstallEffect` (95,000×acres) is computed and discarded.
- **Why it matters:** an optimizing agent always bypasses `install_tile`, the advertised tool,
  and buys tile at ~1/3–1/8 of its published price; the "catalog cost" claim is misleading and
  the economics depend on which name the agent uses.
- **Fix:** one pricing authority. Either make `tileInstallationCostCents` the sole source and
  have `hire_contractor service=tiling` charge the same basis (or delete the contractor tiling
  branch), or make the direct tool pass the contractor `remainingCapacityPct` when a contractor
  installs. Have `contractorTileInstallEffect` call `derivedDrainageGeometry`/`installTile` with
  the same geometry and set `installYearIndex` so both paths persist the same asset.
- **Regression scenario (positive):** install the same field via `install_tile` and via
  `hire_contractor service=tiling` on equivalent seeds; the charged `costCents`, stored
  `drainage` (design, geometry, install year) and NAV basis are identical.
- **Regression scenario (negative):** a contractor tiling hire on a field already tiled is
  refused (`already tiled`) and no double charge or second asset is posted.

### TD-04 — Medium — caller-chosen design coefficient at a flat per-acre price

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/field-work.ts` (`install_tile`); `src/farmbench/engine/tile-drainage.ts#TILE_DESIGN_BOUNDS`, `validateTileSystem`.
- **Observed:** the handler honors `spacingM`, `depthM`, `drainageCoefficientMmPerDay` within
  `[1,50]` mm/day and `[5,60]` m / `[0.3,3]` m, then charges
  `tileInstallationCostCents(acres, system)` where `installCostCentsPerAcre` is always fixed at
  95,000. A 50 mm/day design (4.2× drainage) costs exactly the same as 12 mm/day.
- **Why it matters:** the coefficient is a direct yield/trafficability lever, so the agent can
  buy the best system for the base price; it also makes "catalog-derived cost" only half true.
- **Fix:** price the design (e.g. a catalog curve per mm/day and spacing), or lock the design to
  `DEFAULT_TILE_SYSTEM` until calibration. Keep the bounds check.
- **Regression scenario (positive):** the quoted and charged cost rises monotonically with
  `drainageCoefficientMmPerDay`, and an out-of-band coefficient is rejected before any write.
- **Regression scenario (negative):** identical design both times yields the same cost, and
  the install rejects an unsupported spacing/depth without a ledger posting.

### TD-01 (prior D-01) — Medium — tile repairs are capitalized instead of expensed

- **Evidence class:** source-verified; **historical** ID preserved.
- **Location:** `src/farmbench/tools/registry/infrastructure.ts` (`repair_tile` ledger at ~1183);
  `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (ledger at ~199).
- **Observed:** both repair postings `debit 'structures'`. `repairInfrastructureAsset` in the
  same subsystem correctly debits `'repairs'` (expense).
- **Why it matters:** repair cost never hits the P&L as an expense; it increases the structures
  asset account instead (although NAV is state-based, the ledger and reported cost of repairs
  are inconsistent, and repair is treated as capital improvement).
- **Fix:** change both tile repair postings to `accountId: 'repairs'`, matching
  `repairInfrastructureAsset`.
- **Regression scenario (positive):** after `repair_tile`, `ledger` shows a debit to `repairs`
  (not `structures`) for `tileBlowoutRepairCostCents` and `cash` falls by the same amount.
- **Regression scenario (negative):** no `structures` debit exists for the repair, and a second
  `repair_tile` returns `NO_BLOWOUT` with no new ledger row.

### TD-06 — Medium — controlled-outlet reported capacity is stuck at day-0 retention

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/tile-drainage.ts#outletControlFactor` (calls
  `controlledDrainageRetention(field, currentDay ?? field.outletSetDay ?? 0)`) and
  `effectiveDrainageCoefficientMmPerDay` (never supplies a current day);
  `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`.
- **Observed:** `effectiveDrainageCoefficientMmPerDay` always prices a controlled outlet with
  retention 0.35 (age 0), while the live agronomy path passes `completedClock.day` and grows
  retention to 0.6 after 30 days. `get_drainage_status` and `drainageTrafficabilityGain` therefore
  report a different effective coefficient than the live threshold uses.
- **Fix:** thread the current day into `effectiveDrainageCoefficientMmPerDay` /
  `outletControlFactor` (or make the retention age a persisted derived value) and pass the same
  day from every reader, including `get_drainage_status` and `drainedWaterloggingFactor`.
- **Regression scenario (positive):** set `outletControl: 'controlled'` with `outletSetDay=0`;
  at day 40 `get_drainage_status.effectiveDrainageMmPerDay` reflects retention 0.6, matching the
  agronomy threshold.
- **Regression scenario (negative):** a free outlet reports retention 0 and the full design
  coefficient; a blocked outlet still reports the 0.25 multiplier.

### TD-07 — Low — repair leaves a stale persisted trafficability gain

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`;
  `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`.
- **Observed:** neither clears `trafficabilityGain`. `tileReopensField` trusts the persisted
  `trafficabilityGain` over the live `drainageTrafficabilityGain(field)`, so on the day a blowout
  is repaired the saved gain can still be the blown-out value (0.0225) until the next
  `advanceDrainageNight`.
- **Fix:** clear `trafficabilityGain` in `repairTileBlowout` (or have `tileReopensField` take the
  minimum of persisted and live gain every call).
- **Regression scenario (positive):** after `repair_tile`, `tileReopensField` reproduces the
  healthy gain on the same tick; a blocked outlet still reports the reduced gain.
- **Regression scenario (negative):** a blown-out tile keeps its low gain until repaired.

### TD-05 — Low — `lat.md/weather.md` claims a blowout repair order that does not exist

- **Evidence class:** source-verified; prior note D-08.
- **Location:** `lat.md/weather.md` (line ~39: "queues a `repair_tile` work order built with
  `planOperation` and `createWorkOrder`"); `src/farmbench/engine/agronomy-field-weather.ts`
  (`repairOrders` parameter, never populated); `src/farmbench/engine/agronomy.ts` (local
  `repairOrders` array passed to no push).
- **Observed:** no code creates a `repair_tile` work order. The `repair_tile` work-order
  completion branch in `crop-interventions.ts`/`crop-completion.ts` is therefore unreachable in
  normal play. Direct `repair_tile` is the only recovery path and works once.
- **Fix:** either update the doc to say the blowout emits a notice naming `repair_tile` (and
  delete the dead `repairOrders` plumbing), or actually queue the order via the scheduler's
  `createWorkOrder` when `repairOrders` is non-empty.
- **Regression scenario (positive):** doc and code agree; a storm blowout emits one `TILE_BLOWOUT`
  notice naming `repair_tile`, and no phantom work order appears.
- **Regression scenario (negative):** `repair_tile` completes exactly once; repeating it returns
  `NO_BLOWOUT`.

### TD-08 — Low — blowout alert copy overstates remaining drainage

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/observe-alerts.ts` (`drainage:blowout:<field>`, message
  "effective drainage is throttled to 15%").
- **Observed:** `applyTileBlowout` also multiplies `tileCondition` by 0.6, so the effective
  coefficient is `0.15 × 0.6 = 0.09` of design, not 15%.
- **Fix:** compute and print the actual factor/throttle from
  `effectiveDrainageCoefficientMmPerDay`/design, or say "the outlet factor is 0.15 and condition
  drops to 60%".
- **Regression scenario (positive):** the emitted alert text matches the computed effective
  ratio for a freshly blown-out tile.
- **Regression scenario (negative):** a healthy tile emits no blowout alert.

### TD-09 — Low — `get_drainage_status.blowoutProbability` reads 0 on every calm day

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/infrastructure.ts` (`get_drainage_status` blowout
  probability block) and `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`.
- **Observed:** the field is computed from today's rain/wind through the storm gate; it is 0
  whenever `rainMm < 25 && windMs < 15`, so an agent reading it on a dry day may conclude tile
  blowout risk is nil.
- **Fix:** also expose the seasonal/base `tileBlowoutProbability` (or name the field
  `stormBlowoutProbabilityToday` and add `seasonalBlowoutProbability`).
- **Regression scenario (positive):** on a dry day the status still publishes a nonzero
  seasonal risk and 0 for a non-storm night.
- **Regression scenario (negative):** on a qualifying storm night the storm probability is the
  value the Night roll will use.

### TD-10 — Low — `repair_tile` advertises an ignored `repairCostCents` argument

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/input-schema-fallbacks.json` (`repair_tile` keys include
  `repairCostCents`); `src/farmbench/tools/registry/infrastructure.ts` (`repair_tile` handler
  never reads it; cost from `tileBlowoutRepairCostCents`).
- **Observed:** the generated provider schema accepts `repairCostCents` and the ignored-arg
  policy treats it as honoured (it is in the recorded fallback surface), while the value is
  silently discarded and not echoed.
- **Fix:** remove `repairCostCents` from the `repair_tile` fallback key list (the engine already
  derives the cost); if kept, echo it in `ignoredArgs`.
- **Regression scenario (positive):** passing `repairCostCents` either fails validation or is
  echoed as ignored, and the charged cost stays `tileBlowoutRepairCostCents(field)`.
- **Regression scenario (negative):** a caller-supplied cost never appears in the ledger.

### TD-11 — Low — default infrastructure asset id collides across years

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset`
  (`const id = stringArg(input,'assetId') || \`${kind}-${state.clock.day}\``).
- **Observed:** without an explicit `assetId`, registering the same kind on the same crop day in
  a second year produces a duplicate id; `addInfrastructureAsset` throws and the tool returns
  `VALIDATION_ERROR` after the caller has already passed the cash gate.
- **Fix:** include `state.clock.yearIndex` in the default id (or derive the next sequence) instead
  of day.
- **Regression scenario (positive):** registering a ditch on day 90 of year 0 and year 1 yields
  two distinct ids and assets.
- **Regression scenario (negative):** an explicit duplicate `assetId` is still refused with no
  cash movement.

## Resolved / not reproducible since the prior audit

| Prior item | Current source check | Status |
|---|---|---|
| L-63-1 (`projectFieldBlocks` drainage fields) | `observe-views.ts#projectFieldBlocks` now spreads `tileInstalled`, `tileBlowout`, `tileBlowoutDetail`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, fractions, `outlet*` from `field.drainage` | **resolved** (source-verified) |
| TD-03 (dead `drainageNightEffects`) | live Night caller: `automation.ts#runNightAutomations` → `advanceDrainageNight` → `drainageNightEffects` | **resolved** (source-verified) |
| TD-01/D-02 (`install_tile` installs `DEFAULT_TILE_SYSTEM`, never validates design, echoes design fields) | `install_tile` now reads caller design fields, validates through `validateTileSystem` against `TILE_DESIGN_BOUNDS`, and does not echo them in `ignoredArgs`; only the cost field remains non-caller | **resolved** (source-verified) |
| D-08 (auto-queued blowout repair is an unbound `construct` order) | no auto-queued repair order exists in current source (the `repairOrders` array is dead); direct `repair_tile` completes once | **resolved / no longer reproducible** (source-verified) |
| M-63-1 (duplicate repair) | `repair_tile` returns `NO_BLOWOUT` when not blown out; `repairTileBlowout` clears `tileBlowout` | **not reproducible** (source-verified) |

## Notes

- This audit did not modify `src/`, tests, catalogs, config or `lat.md/`.
- No runtime probe was executed; all claims are source-verified or dated committed-artifact.


---

## Implementation status (post-remediation)

All open findings were re-verified against current source on 2026-12-31. Two findings
(TD-04 design pricing and TD-05 auto-queued repair order) were already fixed by the
prior compaction-trafficability remediation and were re-confirmed with regression
tests rather than re-fixed. The remaining findings were implemented and covered by
`tests/unit/engine/tile-drainage-v6-remediation.test.ts` plus the existing
`tests/unit/engine/storm-tile-blowout-readiness.test.ts`,
`tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts`, and
`tests/unit/v6-compaction-trafficability-farmer.test.ts`.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| TD-01 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/infrastructure.ts` (`repair_tile` ledger debit `structures` → `repairs`); `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` debit `structures` → `repairs` | `tile-drainage-v6-remediation.test.ts` “TD-01 tile repairs are expensed, not capitalised” (repairs debit equals `tileBlowoutRepairCostCents`, no `structures` entry, `NO_BLOWOUT` repeat writes no ledger row) | Repair cost is now an expense, not a capitalised structures debit |
| TD-02 | High | **Implemented and verified** | `src/farmbench/engine/work-windows.ts#WorkWindowOptions.trafficEnablingTool`, `trafficabilityEnablingTool`; `src/farmbench/tools/registry/scheduler.ts` `start_work_order` schema admits `trafficOverride`; `src/farmbench/tools/input-schema-fallbacks.ts` audited `trafficOverride` for `start_work_order`/`plant_field`/`spray_field`/`harvest_field`/`hire_contractor`; `src/farmbench/tools/registry/field-work.ts` `harvest_field` schema; `src/farmbench/engine/work-window-block.ts`; `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/tools/registry-work-order-activation.ts` (all consume the field-aware enabling tool). `fieldWorkable`/`fieldTrafficableForWork` gates were already in place. | `tile-drainage-v6-remediation.test.ts` “TD-02 tiled trafficability refusals name a tiled-field follow-up”; `v6-compaction-trafficability-farmer.test.ts` CT-02/CT-04/CT-10 (15/15 pass) | A trafficability refusal on a tiled field now names `end_day`/`repair_tile`/`manage_water_ops` instead of `install_tile`; `start_work_order` accepts the documented `trafficOverride` recovery |
| TD-03 | High | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts` `BASE_RATE_CENTS.tiling` 12,000 → 95,000 (same catalog basis as `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre`); contractor geometry/install-year were already aligned in `contractorTileInstallEffect` | `tile-drainage-v6-remediation.test.ts` “TD-03 …” (base-rate equality; contractor rate ≥ catalog; same design/year/geometry); `contractors-tile-drainage-installer.test.ts` (47/47 across both files) | Contractor tiling is no longer 1/3–1/8 of the public `install_tile` price; capacity/standing still scale the shared catalog base |
| TD-04 | Medium | **Verified implemented (pre-existing fix + new test)** | `src/farmbench/engine/tile-drainage.ts#tileInstallRateCentsPerAcre`, `tileInstallationCostCents`, `validateTileSystem`; `src/farmbench/tools/registry/field-work.ts` `install_tile` | `tile-drainage-v6-remediation.test.ts` “TD-04 tile design pricing and bounds”; `v6-compaction-trafficability-farmer.test.ts` CT-04a | Higher drainage coefficient now costs proportionally more; out-of-band design rejected before any write |
| TD-05 | Low | **Verified implemented (pre-existing fix + re-check)** | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` queues `createWorkOrder({ operation: 'repair_tile' })` via `planOperation`; `src/farmbench/engine/agronomy.ts` appends `repairOrders` to `state.workOrders`; `lat.md/weather.md` matches the code | `storm-tile-blowout-readiness.test.ts` “a blowout persists, queues a repair_tile order, and repair restores 90% capacity” (7/7 pass) | No behavior change this pass; the dead `repairOrders` plumbing is live |
| TD-06 | Medium | **Implemented and verified** | `src/farmbench/engine/agronomy-field-weather.ts` `pondDepthMmForField(..., context.completedClock.day)`; every `effectiveDrainageCoefficientMmPerDay` / `controlledDrainageRetention` reader was confirmed to pass `clock.day` | `tile-drainage-v6-remediation.test.ts` “TD-06 controlled-outlet reads reflect the live retention age” (day 40 retention 60%, effective 4.8 mm/day) | Pond depth now ages the blocked/controlled throttle the same way live drainage does |
| TD-07 | Low | **Implemented and verified** | `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` clears `trafficabilityGain` | `tile-drainage-v6-remediation.test.ts` “TD-07 repair clears the stale persisted trafficability gain” | Repair immediately re-derives the healthy gain instead of waiting for the next Night |
| TD-08 | Low | **Implemented and verified** | `src/farmbench/engine/observe-alerts.ts` `drainage:blowout:<field>` message now computes the actual effective % of design (9% fresh, condition 60%) | `tile-drainage-v6-remediation.test.ts` “TD-08 blowout alert states the real effective throttle” | Alert text says the computed throttle (outlet 0.15 × condition 0.6 = 9%) |
| TD-09 | Low | **Implemented and verified** | `src/farmbench/tools/registry/infrastructure.ts` `get_drainage_status` and `src/farmbench/tools/registry/observability.ts` `get_drainage_risk` publish `seasonalBlowoutProbability` (calm-weather base, non-storm) alongside today's storm `blowoutProbability` | `tile-drainage-v6-remediation.test.ts` “TD-09 calm-day seasonal blowout risk is published” | New additive field; existing storm probability unchanged |
| TD-10 | Low | **Implemented and verified** | `src/farmbench/tools/input-schema-fallbacks.json` removed `repairCostCents` from `tools.repair_tile` | `tile-drainage-v6-remediation.test.ts` “TD-10 repair_tile no longer advertises repairCostCents” (schema omits it; call rejected; no mutation) | Caller-supplied `repairCostCents` is now rejected at the schema boundary |
| TD-11 | Low | **Implemented and verified** | `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset` default id `${kind}-${yearIndex}-${day}` | `tile-drainage-v6-remediation.test.ts` “TD-11 default infrastructure asset ids do not collide across years” | Default ids now include the crop year |
