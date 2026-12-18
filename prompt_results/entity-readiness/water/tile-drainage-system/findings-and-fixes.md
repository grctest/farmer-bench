# Findings and fixes — tile drainage system

Re-derived from current source on 2026-12-18; prior finding IDs retained as historical leads only. All findings below are **source-verified**; no runtime probe was performed. Severity counts: **High 1, Medium 3, Low 2**.

## TD-01 — High (core economic state missing) — installed tile capital absent from NAV

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile:1461-1473` posts a `structures` debit / `cash` credit for `tileInstallationCostCents` (95,000¢/acre); `src/farmbench/engine/scoring.ts#computeDetailedNav:790-796` builds `structures` only from `state.structures[]`, `infrastructureAssetNavValueCents` and `manureFacilityNavValueCents`. `grep` for `drainage|tile|waterway` in `scoring.ts` returns no matches.
- **Why:** a durable, condition-bearing improvement is expensed to a ledger account that NAV never reads, so buying tile permanently lowers measured net worth and a blowout cannot write it down; materially misleading economic state.
- **Exact fix:** add a tile bucket to `NavBreakdown`/`NAV_BUCKET_PRODUCERS` and a producer in `src/farmbench/engine/scoring-nav-helpers.ts` (or `scoring.ts`) that values each installed `field.drainage` from `tileInstallCostCentsPerAcre × field.acres × tileCondition` (with the condition floor and a single forced-liquidation haircut), include it in `computeDetailedNav`'s asset sums and `reconcileNavBreakdown`, and mirror the same value in `NAV_BUCKET_BASES`/`navBasisLabels`; alternatively create a `state.structures` record at install so the existing structures bucket prices it. Do **not** double count (keep it out of the audit-only fields).
- **Positive regression (source + seeded run):** install tile — cash falls by exactly 95,000¢/acre and NAV stays flat (cash −X, tile asset +X); `get_nav_breakdown` publishes a nonzero tile bucket whose value tracks `tileCondition`.
- **Negative regression:** a seeded blowout reduces the tile bucket (not cash a second time), and `repair_tile` restores it while posting only the 8% bill; a second `install_tile` cannot add a second bucket.

## TD-02 — Medium (materially misleading alert) — winterisation alert on dryland fields

- **Where:** `src/farmbench/engine/observe-alerts.ts:1275-1293` — inside the per-field alert loop, `winterisationStatus(...)` is computed for every field and `if (winter.overdue)` pushes a `high` `winterisation:${field.id}` alert with `enablingTool: 'winterise_irrigation'`, with no `hasIrrigationSystem(...)` guard.
- **Why:** after day 280 every dryland field is flagged as having un-winterised irrigation and pointed at an action that returns `NO_IRRIGATION_SYSTEM` (`water-operations.ts:261-269`); persistent false high-severity friction.
- **Exact fix:** wrap the `winterisationStatus` block in `hasIrrigationSystem({ fieldId: field.id, ...(state.water === undefined ? {} : { water: state.water }), ...(field.pivotUniformityPct === undefined ? {} : { pivotUniformityPct: field.pivotUniformityPct }) })`, reusing the same predicate already imported at `observe-alerts.ts:268` and used at `:1361`.
- **Positive regression:** an irrigated field past day 280 with no current-year winterisation stamp still produces the alert naming `winterise_irrigation`.
- **Negative regression:** a dryland (no pivot, no farmstead well) field past day 280 produces no `winterisation:<id>` alert; a field winterised this year produces none.

## TD-03 — Low (hidden/lifecycle state) — inspection stamps have no reader or inspection action

- **Where:** `src/farmbench/engine/tile-drainage.ts#FieldDrainage:64-66` declares `lastTileInspectionDay`/`lastTileInspectionYear`; the only writer found is `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion:215-216` (on a completed `repair_tile` work order). No observation, status tool, alert, or standalone `inspect_tile` action reads them (grep over `src/farmbench` finds no other uses).
- **Why:** an inspection/repair date is persisted but never surfaces, so a player cannot see when the grid was last checked except by remembering a blowout; repair via the direct `repair_tile` handler (`infrastructure.ts:1050-1138`) does not stamp it at all.
- **Exact fix:** add `lastTileInspectionDay`/`lastTileInspectionYear` to the `get_drainage_status` row in `infrastructure.ts#get_drainage_status:992-1034`, and have the direct `repair_tile` handler stamp them from `state.clock` alongside `repairTileBlowout`; optionally expose a lightweight `inspect_tile` action that stamps the date without clearing a blowout (guarded by a once-per-day marker).
- **Positive regression:** after a repair the status row shows the inspection year/day and a near-1 condition.
- **Negative regression:** a grid never repaired shows no stamp and no crash; a second same-day inspection cannot advance the stamp twice.

## TD-04 — Medium (silent negative cash / no recovery path) — annual maintenance posts with no cash guard

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight:384-423` posts `annualMaintenanceCents` (`tileAnnualMaintenanceCents` + `waterwayAnnualMaintenanceCents`, 250¢/acre + 1,200¢/acre × waterway fraction) on day 1 as a `utilities` debit / `cash` credit and recomputes `cashCents = accountBalanceCents(ledger,'cash')`. There is no `finance.cashCents >= annualMaintenanceCents` check and the `DRAINAGE_MAINTENANCE` notice carries no `enablingTool`.
- **Why:** a cash-poor farm can go negative and is swept into the operating line by the finance night without an explicit payable or notice; the player never learns a borrow action is needed.
- **Exact fix:** in `advanceDrainageNight`, if `annualMaintenanceCents > next.finance.cashCents`, route the uncovered amount through the obligation path used elsewhere (`finance/obligations-night.ts#postUncoveredObligation`) and add `enablingTool: 'borrow_operating_line'` (or `pay_obligation`) plus the amount to the `DRAINAGE_MAINTENANCE` notice; keep the existing single posting for cash-sufficient farms and preserve `assertSummaryInvariants` cash/ledger agreement.
- **Positive regression:** a cash-sufficient farm posts exactly once on day 1 with a balanced ledger and a notice stating the charge.
- **Negative regression:** a cash-short farm posts no negative cash, carries a payable once, and sees a notice naming the borrow/pay tool; a second Night pass cannot re-post.

## TD-05 — Low (argument/visibility drift) — `install_tile` ignores design args and status hides the grid

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile:1422-1431` sets `system = DEFAULT_TILE_SYSTEM` unconditionally and has a dead `ignoredArgs` branch for `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, etc.; `tile-drainage.ts#validateTileSystem` is called only on that fixed default. Those keys are absent from `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`/`#TOOL_ARG_KEYS_BY_NAME`, so `registry.ts#validationSchemaFor('field_work', true)` rejects them at dispatch (`additionalProperties: false`) before the handler runs. `infrastructure.ts#get_drainage_status:992-1034` publishes condition and effective coefficient but not `tile.spacingM`, `tile.depthM` or `tile.drainageCoefficientMmPerDay`.
- **Why:** an agent cannot express a tile design at all (boundary `VALIDATION_ERROR`), the handler's echo branch is unreachable on the public path, `validateTileSystem` never sees a non-default design, and the installed design cannot be read back from status.
- **Exact fix:** either (a) register the design keys in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME['install_tile']` (so both provider and dispatch schemas admit them), build `system` from those keys and call `validateTileSystem` before charging (rejecting out-of-range values with a `VALIDATION_ERROR` naming `TILE_DESIGN_BOUNDS`), or (b) keep the fixed default and delete the dead `ignoredArgs` branch; in both cases add `tileDesign: { spacingM, depthM, drainageCoefficientMmPerDay, installCostCentsPerAcre }` to the `get_drainage_status` row from `drainage.tile`. Use the registered `ALREADY_INSTALLED` code for the second-install rejection instead of a generic `VALIDATION_ERROR`.
- **Positive regression:** a valid caller design installs as requested and status reports the same numbers; status reports 15/1.1/12 for the default grid.
- **Negative regression:** an out-of-range spacing/depth/coefficient is refused with no cash post and no field mutation; a second install returns `ALREADY_INSTALLED`.

## TD-06 — Medium (materially misleading enabling tool) — `get_drainage_status` points at the livestock water tool

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status:1029-1034` sets `enablingTool: 'manage_water'` for a tiled, non-blown field. `manage_water` is registered in `src/farmbench/tools/livestock/livestock.ts:181-197` with `domain: 'livestock'`, `prerequisite: 'livestock'`, `available: state.livestock.length > 0`; the correct tile tool is `manage_water_ops` (`water-operations.ts#waterOpsToolEntries`, actions `outlet`/`block`/`unblock`).
- **Why:** the hint resolves to a real but unrelated tool and is hidden entirely on a herd-free farm, so an agent following it either manages livestock water or sees an unavailable tool, never controlling the drainage outlet.
- **Exact fix:** change the fallback branch to `enablingTool: 'manage_water_ops action:outlet'` (and point at `manage_water_ops action:block` when the next lever is a blocked outlet); add the hint to `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` coverage so an action-qualified hint cannot drift to a wrong domain again.
- **Positive regression:** a tiled, non-blown field's status row names `manage_water_ops action:outlet`, and a blocked field names `manage_water_ops action:unblock`; both resolve via `resolveToolName`/`parseToolReference`.
- **Negative regression:** an un-tiled field still names `install_tile`, a blown field still names `repair_tile`, and no drainage hint points to a `livestock` domain tool.

## Resolved since prior audit (do not re-report as open)

- **Blowout risk field-derived:** `agronomy-field-weather.ts#blowoutProbabilityForField` uses `soil.ts#slopePctForField` and cover via the managed-field settlement, passing them into `tileBlowoutProbability`/`stormTileBlowoutProbability`; `infrastructure.ts#get_drainage_status` does likewise. Source-verified.
- **Setbacks feature-derived:** `water-rights.ts#fieldSetbackDistancesFromFeatures` / `#withFieldSetbacks` supply `fieldWaterSetbackCheck` at settlement and `field-work-irrigation-gates.ts#assertIrrigationOrderGates` at order time. Source-verified.
- **Night drainage effects live:** `automation.ts#advanceDrainageNight` calls `drainageNightEffects` and is reached from `runNightAutomations` ← `scheduler/index.ts#runScheduler` ← tick `scheduler`; flood trafficability uses `calibrated-weather.ts#majorFloodTrafficabilityDays` via `#majorFloodDurationTicks` ← `events.ts#armCatalogEvent`. Source-verified.
- **`applyWinteriseCompletion` has live callers** (`tools/registry-work-orders.ts:2583`, `crop-completion.ts:1773`), refuting the doc drift note. Source-verified.

## Shared notes

- The advisory/live split was checked from source: `yield.ts#waterStressFactor` has no production caller; `soil.ts#waterStress` reaches `agronomy.ts#etWaterQualityFactor` and the ET-deficit path; `timing-curves.ts#lodgingLossFactor` is advisory. `fieldWaterBudgetView` is a genuine read-only advisory reader on `get_field_status`, not a mislabelled gate.
- No fixed-seed economics evidence exists; no runtime dispatcher path was re-probed.
