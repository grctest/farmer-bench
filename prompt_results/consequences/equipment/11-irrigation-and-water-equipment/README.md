# Consequence audit - irrigation and water equipment

Source-first audit of omitted, delayed, misconfigured, frozen, broken or
contaminating irrigation and farm water supply: the `irrigation_pivot` machine,
the `water_system` structure, and the `well`/`pump` infrastructure kinds, with
crop, livestock, dairy, power, neighbour, finance and NAV as coupling paths.

All material claims are labelled **source-verified**, **committed-artifact**,
**runtime-probed** or **historical**. Nothing in this audit was runtime-probed:
no probe was authorized, and no tests, lint, typecheck, `lat check`, full check
or live provider was run.

## Scope and asset seams

| Asset / id | Catalog vs persisted id | Required coverage | Upkeep / calibration / cleaning / winterisation | Failure, spread and recovery focus |
|---|---|---|---|---|
| Irrigation pivot `irrigation_pivot` | Catalog `equipmentId` `irrigation_pivot`; purchased instance gets a generated `machineId` from `src/farmbench/core/ids.ts#nextMachineId` | `irrigate_run`, `winterise_irrigation`; T2 self-propelled, 12 L/h, 100 L tank, 28-day lead, 12,000,000c, no used/lease price [source-verified `src/farmbench/catalog/data/equipment.json`] | `inspect_pivot` → `walkPivotInspection`; `pivotUniformityFactor`; `manage_water_ops pivot` → `servicePivot` / `PIVOT_SERVICE_COST_CENTS`; winterise via `winterise_irrigation` / `manage_water_ops winterise` at `WINTERISATION_DEADLINE_DAY` 280 for `WINTERISATION_COST_CENTS` 6,000; cold-soak lay-up [source-verified] | Missed irrigation, over/under-watering, uniformity loss, freeze/burst, pump failure after dispatch, drought compounding, crop loss, field-value and NAV effects |
| Water system `water_system` (structure) | Persisted structure id `water_system` in `src/farmbench/engine/scenario.ts#STRUCTURES`: 1 farmstead, condition 70, 500,000c | `waterSystemStatus`, stock-water and freeze state | Inspect/repair via `repair_structure` (construct order required) or `manage_livestock action=water waterAction=repair`; storm/flood protection; trough heat (`checkStockWater`, `STOCK_WATER_ICE_BREAKING_CENTS`) [source-verified] | Supply failure spreading to crops and livestock, frozen supply, condition decay, refusal of water-dependent work, repair cost, resale and year persistence |
| Well / pump (`well`, `pump` infrastructure kinds) | Persisted infrastructure asset ids (registered through `register_infrastructure_asset`); not opening assets | `INFRASTRUCTURE_ASSET_KINDS`; `wellCapacityMm`, `DEFAULT_WELL_FLOW_LPM`; water rights (`buy_water_right` → `acquireWaterRight`, `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`) | `inspect_infrastructure_asset` / `repair_infrastructure_asset`; overdue cycle `infrastructureOverdueDays`; pump energy `DEFAULT_ENERGY_KWH_PER_ML` [source-verified] | Pump breakdown cutting irrigation and stock water, capacity exceedance, expired rights, drought, cascade to milking/cooling, repair cost, compliance and valuation |

All three rows are covered for missed windows, over/under-watering, freeze
damage, supply failure to crops and livestock, drought compounding, sale /
valuation and year persistence in the gate files and
`causal-chain-matrix.md`.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default). Repeat seeds `2` and `3` are specified by the prompt and were not executed (no probe authorized) |
| Ruleset | `standard` (declared) |
| Opening scenario | Canonical standard opening from `src/farmbench/engine/scenario.ts#buildStartingState` |
| Observability / detail | `full` / livestock `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730-day carryover and `realism_v1` zone/grid water drift are specified but not executed |

Run identity is committed-artifact / configuration-level; no runtime resolution
is claimed for ruleset, detail or horizon.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` for this audit.
- **committed-artifact** - `lat.md/**` design docs, root `README.md`,
  `CHANGELOG.md`, catalog JSON and prior `prompt_results/**`.
- **runtime-probed** - none. No runtime was re-probed.
- **historical** - prior audit reports in this folder, used only as leads.

## Overall verdict

**Partially functional.**

### Technical support

**Partially functional.** The core water chain is real and stateful: rights,
well capacity with the drought discount, saturation and wilting gates,
burst-pipe physical gating, winterisation stamps, pivot uniformity settlement,
pump/well order gating, stock-water freeze, sensor drift/recalibration and
drainage runoff stamps all have live callers [source-verified]. Four technical
defects are material:

1. **High** - zone-scoped irrigation credits every zone and the whole field.
2. **High** - paid frost protection is consumed one Night late and applied as a
   quality penalty, so it can lower yield on a non-lethal night.
3. **High** - a pump failing after dispatch only emits a notice; irrigation
   completion still delivers water.
4. **High** - the burst-spill containment/cleanup path has no public caller;
   `repair_burst_pipe` clears the burst without a spill record.

### Economic result

**Partially functional.** Every settled cost does post once and reconcile:
pumping electricity (`utilities`/`cash`), winterisation 6,000c, burst repair
65,000c once per field-year, pivot service 6,000c, trough heater 3,500c,
ice-breaking 600c, sensor recalibration 3,500c, water-system repair 25,000c or
condition-proportional, pivot capital 12,000,000c, and water-right capital
valued at 1,000c/acre [source-verified]. But several priced consequences are
not wired to settlement: the drought outlet dock (`payableMultiplier` is never
consumed), the burst-spill cleanup (unreachable), and the frost-protection arm
whose expected value is negative except for the one-night-late stand rescue.
The pivot is capital-gated (12,000,000c vs 10,000,000c opening cash) but
financeable through `buy_machine financed` [source-verified].

## Coverage caveats

- Well and pump are **not** opening infrastructure. `OPENING_INFRASTRUCTURE` in
  `src/farmbench/engine/scenario.ts` registers only `grain_bin` and `silo`; the
  prior audit's README claim that well/pump assets exist at opening is
  historical and wrong for current source.
- The pivot is not in the opening fleet; it must be bought (28-day lead,
  12,000,000c) and delivered before an irrigation order can bind it.
- `water_system` exists at opening as a structure, but no well/pump asset is
  attached until the agent registers one.
- Runtime effects (exact seed weather, drought timing, frost nights) were not
  re-probed; chains are derived from source callers and published constants.
- Prior audits are historical leads only; `findings-and-fixes.md` records each
  prior finding as still open or resolved against current source.
