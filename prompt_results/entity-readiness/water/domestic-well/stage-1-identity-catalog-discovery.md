# Stage 1 - Identity, catalog and discovery (domestic well)

**Verdict: Partially functional** [source-verified]. The `domestic_well` row exists with the advertised numbers, loads through the validated catalog, and is exposed by `get_water_status` with a deterministic drought curve. The engine-facing mapping drops `reliability_pct`, and the reclaimed-source branch is unreachable.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40` (40 ac, `home_yard`), horizon 365 days / 1,460 ticks. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | Exactly one `get_water_status` entry (`tools/registry/water.ts#waterToolEntries`, order 103, domain `water`, phase `*`); no placeholder, no shadow registration. |
| Reachable | pass | No `available` predicate and no `prerequisite` domain on the entry, so `availableToolsForState` admits it in every phase. |
| Executed | pass | Provider call routes to the real handler in `waterToolEntries`; it reads state and returns data without mutating it. |
| Effective | partial | The readout uses the catalog helpers (`waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceDailyCapacityLpm`, `waterSourceCostCents`, `selectWaterSource`) but `sourceToEngine` drops `reliability_pct`, so the engine-level `WaterSourceLike` contract cannot reproduce reliable flow on its own. |
| Observable | pass | `data.sources[]` publishes per-source reliability, availability factor, reliable flow, daily capacity, ideal and efficiency-adjusted cost, plus `droughtSeverity` and `recommendedSourceId`; `data.fields[]` publishes per-field well-capacity mm. |
| Settled | n/a | Read-only tool; no ledger or NAV effect. |
| Repeatable | pass | Pure function of persisted state and catalog; same inputs give the same output. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `get_water_status` (`water.get_status`). Generated read schema. Its provider schema keeps only `cursor`, `from_day`, `limit`, `to_day`, `year_index`; `plannedMm`/`plannedAcres`, which the handler reads, are not admitted (see DW-13). |
| Registration/availability predicate | `waterToolEntries` order 103; `domain: 'water'`, `phase: '*'`; `isAgentAdmitted` true (no `placeholder`, no `agentSafe: false`); no `available()` and no `prerequisite`. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries` -> `invoke` (get_status branch). |
| Engine mutation | None. It computes `droughtSeverityForState`, `irrigationWindowAdvice`, `selectWaterSource`, `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceDailyCapacityLpm`, `waterSourceCostCents`, `resolveDroughtOutlets`, `wellCapacityMm`, `winterisationStatus`, `burstActive`, `irrigationEnergyCostCents`. |
| Scheduler/Night caller | None (read tool). |
| Persisted state/invariants | Reads `state.water` (rights, wells, irrigationEvents), `state.fields`, `state.events`. `assertWater` (`state/invariants-sensing-marketing-water.ts`) validates right ids, `usedMl <= annualLimitMl + 1e-9`, positive well capacity, bounded condition, and real field ids in events. |
| Observation | Also projected into `get_field_status`/`get_observation` as `waterService` (`engine/observe-alerts.ts#fieldDecisionProjection`, `engine/observe.ts#FieldWaterServiceObservation`) and `waterBudget`. |
| Ledger/NAV settlement | None for this tool. The right itself is valued by `engine/scoring.ts#waterRightCapitalCents` (stage 11). |
| Exact source symbols | `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts#loadWaterCatalog`, `#parseWaterCatalog`, `#waterSourceById`, `#waterSourceReliableFlowLpm`, `#waterSourceDroughtAvailability`, `#waterSourceCostCents`, `#waterSourceDailyCapacityLpm`, `#selectWaterSource`; `src/farmbench/catalog/schemas.ts#WaterSourceDefinitionSchema`, `#WaterCatalogSchema`; `src/farmbench/engine/water-rights.ts#WaterSourceLike`, `#droughtAvailabilityForSource`, `#catalogWaterSourceForType`; `src/farmbench/tools/registry/water.ts#waterToolEntries`. |
| Evidence class | source-verified (catalog values are committed artifacts; read at source). |

## Catalog identity (source-verified)

`water.json` has exactly two sources. The domestic row is:

| Field | Value |
|---|---|
| id / name | `domestic_well` / "Domestic well" |
| source_type | `well` |
| max_flow_lpm | 150 |
| annual_limit_ml | 25 |
| energy_kwh_per_ml | 1.8 |
| energy_cost_cents_per_kwh | 12 |
| reliability_pct | 92 |
| provenance | estimate / low |

`WaterCatalogSchema` validates this shape with `additionalProperties: false`; `parseWaterCatalog` then rejects duplicate source ids. `loadWaterCatalog` is part of `catalog/loader.ts#loadCatalogBundle`, so the row enters the run's `LoadedCatalogBundle` and its content hash.

## Drought discovery (source-verified)

`waterSourceDroughtAvailability(domestic_well, s) = 1 - 0.25 s` for `s` in `[0,1]` (wells). `waterSourceReliableFlowLpm(domestic_well, 0.92) = 138`; `waterSourceDailyCapacityLpm` = `round(138 x (1 - 0.25 s))` - 138 at no drought, 104 at full drought. `waterSourceDroughtAvailability` rejects severity outside `[0,1]` and clamps the reliability factor to `[0,1]` in `waterSourceReliableFlowLpm`.

`selectWaterSource` is deterministic: it filters `availability > 0`, `annual_limit_ml x availability >= requiredMl` (and daily LPM when asked), then sorts by `waterSourceCostCents` for the required volume, then reliability descending, then `compareCodeUnits(id)`. With the shipped catalog at no drought the cheaper river source wins for volumes up to 80 ML; the domestic well wins when the river is filtered out (surface availability reaches 0 at severity `0.35 + (1 - 0.75) x 0.5 = 0.475`) or when the daily LPM requirement exceeds the river's. `get_water_status` publishes `recommendedSourceId` from this ordering, so the well is discoverable even when not recommended.

## Naming correction (source-verified)

The prompt speaks of a "`WELL-<fieldId>` right that draws it". Current source separates the two records: the **right** is always `WR-<fieldId>` (`water-rights.ts#permitId`), whatever the source type, while the **well/pump** is `WELL-<fieldId>` (`#wellId`). A domestic-well purchase therefore creates right `WR-F-001` plus well `WELL-F-001`. This is a documentation/naming mismatch, not a missing record.

## Findings

- **DW-12 (Low)** - `WaterSourceLike` loses catalog fields, and the reclaimed curve is unreachable. See [findings-and-fixes.md](findings-and-fixes.md#dw-12).
- **DW-13 (Low)** - `get_water_status` rights/curtailment readout and hidden `plannedMm`/`plannedAcres`. See [findings-and-fixes.md](findings-and-fixes.md#dw-13).

## What is genuinely absent

- No per-source drought history or priority is published by `get_water_status`; only the current severity and factor. `waterPriorityAdvisory` exists but is surfaced through `fieldWaterBudgetView`/`waterService`, not here.
- The catalog carries no reclaimed source, so the `1 - 0.1 s` reclaimed curve has no discoverable row (DW-12).
