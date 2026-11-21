# Findings and Fixes — Tile-Drainage Farmer (v3)

Severity-ranked. This is a new scenario prompt (no v1/v2 folder), so all findings are NEW unless
marked FIXED (verified). "Current code" means the seed-1 probes and source read for this audit.

## D-01 — Controlled-drainage outlet is a no-op (High, NEW)

`manage_water_ops action=outlet` writes `outletControl`/`outletSetDay`
(`src/farmbench/engine/water-operations.ts#setDrainageOutlet`, lines 308–336; registry
`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, lines 82–100). No consumer
reads them: `effectiveDrainageCoefficientMmPerDay`
(`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, lines 91–100) uses
only `tileInstalled/tileCondition/tileBlowout/outletBlocked`; `tileBlowoutProbability`
(`#tileBlowoutProbability`, lines 256–295) declares `outletControl`/`outletSetDay` in its input
type but ignores them; `stormTileBlowoutProbability` (`#stormTileBlowoutProbability`, lines
302–336) forwards only `tileCondition`, `outletBlocked`, `yearsSinceInstall`. Probe: free vs
controlled both `0.05966666666666667` blowout probability and `12 mm/day` effective coefficient.
The persona's signature lever changes nothing.

**Fix:** implement retention semantics in `src/farmbench/engine/tile-drainage.ts`: add a control
factor to `effectiveDrainageCoefficientMmPerDay` driven by `outletControl` and the age since
`outletSetDay` (e.g. hold water in dry periods, release in wet), and consume `outletControl` in
`tileBlowoutProbability`/`stormTileBlowoutProbability` so controlled outlets raise/lower risk
coherently. Add a unit test asserting free ≠ controlled for the same rain/condition.

## D-02 — `outletBlocked` cannot be set from the public surface (High, NEW)

`outletBlocked` gates the `0.25` coefficient multiplier and `+0.08` blowout penalty, but no tool
writes it. The only writer is `applyTileBlowout`, which sets it to `false`
(`src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, line 359). The sole live read is
`src/farmbench/engine/agronomy.ts:484`. So a blocked outlet can never arise in a dispatcher run.

**Fix:** add an outlet action or seeded storm/debris outcome that sets `outletBlocked:true` on a
field (a `manage_drainage action=block/unblock` tool or a weather event in
`src/farmbench/engine/agronomy.ts`), and surface it in the observation (D-03) with a clearing
action.

## D-03 — Orientation cannot see drainage state (High, NEW)

`src/farmbench/engine/observe.ts#buildObservation` (fields built at lines 648–683) and
`src/farmbench/tools/registry/observability.ts#getFieldStatus` (rows at lines 158–192) expose
`trafficable`, `soilWaterMm`, `soilTemperatureC`, crop/compaction/etc. but no tile, condition,
blowout, outlet, waterway, waterlogging, or inspection-due state. Probe: `obs.fields[0]` after a
blowout showed only soil/crop keys; the blowout was visible only in notices and a `work_order`
alert. `get_field_status` showed the same blind spot.

**Fix:** add an optional per-field `drainage` block (tileInstalled, tileCondition, tileBlowout,
outletControl, outletSetDay, outletBlocked, waterwayCondition, lastTileInspectionDay,
waterloggingFactor) in both builders. Add a `drainageAlerts`/`infrastructureAlerts` helper feeding
`buildObservation` whose entries carry `enablingTool` (`activate_work_order`,
`inspect_infrastructure_asset`, `repair_infrastructure_asset`) and severity, following the
`crewHint`/`pendingInputs` pattern described in [[lat.md/tools.md#Observations]].

## D-04 — Blowout repairs stall as `proposed` work orders (Medium, NEW)

`src/farmbench/engine/agronomy.ts` lines 511–536 creates the `repair_tile` order with no
machine/operator; `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` defaults
`status:'proposed'` (line 404) and `machineId/operatorId:null` (lines 399–400). The scheduler only
runs bound/queued orders, so the field stays at the blown coefficient until the agent calls
`activate_work_order`. Probe confirmed `{status:'proposed', machine:null, operator:null}`; the
main observation does emit the right enabling alert, so recovery is possible but manual.

**Fix:** in `src/farmbench/engine/agronomy.ts`, bind the repair order to a state-derived machine
and operator (as tool-created crop-work orders do via
`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`) or at minimum make the
`TILE_BLOWOUT` notice name the order id and `activate_work_order` with concrete arguments.

## D-05 — Most drainage helpers are dead code (Medium, NEW)

No callers in `src/` for: `installTile`, `dailyTileDrainageMm`, `drainageTrafficabilityGain`,
`wetSpotPondingDays`, `waterwayConveyanceShare`, `decayTileCondition`,
`tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`, `waterwaySedimentLossKgHa`,
`yardRunoffRouting` (all in `src/farmbench/engine/tile-drainage.ts`). Consequences: no physical
dewatering, no graded trafficability gain, no tile ageing, no waterway upkeep or sediment charge,
no yard-runoff contamination. [[lat.md/land-water.md#Drainage]] documents these as live behavior.

**Fix:** wire each helper into the appropriate night/agronomy pass: `dailyTileDrainageMm` into
soil water (`src/farmbench/engine/soil.ts#updateSoilWithFlux` or just after it in
`src/farmbench/engine/agronomy.ts`); `waterwaySedimentLossKgHa` into a priced `losses` posting;
`decayTileCondition` on a yearly cadence; `waterwayConveyanceShare` into the water balance; the
two annual-maintenance helpers into the upkeep pass; `yardRunoffRouting` into the night
contamination check. Remove any helper intentionally left as a pure published API from the live
docs to avoid implying settlement that does not occur.

## D-06 — `install_tile` duplicates `installTile` and ignores design-based pricing (Medium, NEW)

`src/farmbench/tools/registry/field-work.ts#install_tile` (lines 861–1003) reconstructs the
drainage record inline (lines 975–989) instead of calling
`src/farmbench/engine/tile-drainage.ts#installTile` (line 78); the helper has no callers. Cost is
forced to `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` (line 912), so caller-supplied
spacing/depth/coefficient do not change the price. Probe: `3,800,000c` regardless of design.

**Fix:** call `installTile` + `tileInstallationCostCents` from the tool and, if design choice is
meant to matter, add a design-cost function in `tile-drainage.ts` that prices spacing/depth and
use it at `field-work.ts:912`.

## D-07 — Fixed-seed season does not reward drainage (Low, NEW / tracked open item)

Seed-1 365-day probes: control `profitCents=-5,407,987`, tiled `-9,207,987` — a difference of
exactly the `3,800,000c` install cost. Drainage's yield/trafficability benefits exist but need an
active crop plan to realize, and the repo-wide profitability floor / fixed-cost-yield calibration
remains open [[lat.md/validity-evidence.md#Baselines]], [[lat.md/agent-readiness.md#Final remediation pass]].

**Fix:** wire the helpers from D-05, then add a wet-regime seed-1 regression comparing a tiled vs
control crop plan on workable days and net NAV. Calibrate from external data, not arbitrary
constants; keep it non-scoring until a profitability floor is agreed.

## Status of post-v2 remediation (verified this audit)

- **FIXED — repair settlement wiring.** `repair_tile` work orders reach
  `applyTileRepairCompletion` via `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (lines 895–900) and the scheduler (line 1195); probe confirmed blowout cleared + repair bill
  posted. The completion handler is not dead code.
- **FIXED — owner-only night passes.** `advanceInfrastructureNight` runs unconditionally at
  night through `src/farmbench/engine/automation.ts#runNightAutomations` (line 66) and the
  scheduler (line 982), so infrastructure failures are live without hired labour.
- **FIXED — fallback schemas / argument expressibility.** `manage_water_ops` outlet arguments and
  `install_tile` design arguments dispatch correctly (probes returned `OK` with expected state).
- **Tracked open (external data / product decision, not re-litigated here):** profitability
  floors and fixed-cost/yield calibration; no arbitrary constants introduced by this audit.
