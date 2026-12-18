# Stage 2 — Cut timing (humidity/calibrated dry-down, moisture-coupled loss, shatter, lot creation)

Verdict: **Partially functional** — settlement is live and state-derived, but a free caller-set microclimate drydown rate can override the calibrated rate (F-04).

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `tools/registry/field-work.ts#fieldWorkToolEntries` → `harvest_field` (order 18, field_work, `'M/A/E'`), closed schema via `schemaWithExtraArgs('harvest_field', ...)` adding header/settings/frost/zone keys; `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`. | source-verified |
| Reachable | Pass | Mature + trafficable field gate (`field-work.ts#closedWindowBlock`); `maybeActivateCropWorkOrder` leaves a proposal with `activate_work_order` unless resources bound; `availableToolsForState` state gates only apply to domain-prereq tools, not harvest. | source-verified |
| Executed | Pass | Work order → `engine/crop-completion.ts#applyCropWorkOrderCompletion` → `crop-completion-harvest.ts#applyHarvestCompletion` → `engine/harvest.ts#harvestToInventory`. Single-writer stamps (`hasCombineLossApplied`, completion id keys). | source-verified |
| Effective | Partial | `estimateHarvestMoisture` (`crop-completion.ts:602–690`) uses `weatherForRunDay` (regime-aware), `calibratedFieldDrydownRate`, `estimateCalibratedHarvestMoisturePct` with humidity VPD and soybean EMC; `moistureCoupledHarvestLossPct` live at `crop-completion-harvest.ts:807`; `soybeanShatterBushelsPerAcre` live at `crop-completion-harvest.ts:374`; `harvestGrade`/`moistureDiscountCents` in `harvest.ts`. **Gap:** `field.microclimate.drydownRatePctPerDay` (set free by `set_field_microclimate`) is passed as `drydownRateOverridePctPerDay` (`crop-completion-harvest.ts:744–762`), overriding calibrated drydown in `estimateCalibratedHarvestMoisturePct` (F-04). | source-verified |
| Observable/recoverable | Pass | `observe-views.ts#harvestExplainView` publishes `qualitySplit` (settled moisture, test weight, field loss) using the same helpers; `get_field_harvest_outlook` advisory; frost/trafficability/work-window refusals carry enabling tools. | source-verified |
| Settled/durable | Pass | `harvestToInventory` mints integer bushels with `moisturePct`, `grade`, `valueCents`, `donRiskPct`, stamps `storageQuality`/wet clock via `wetHoldingClockAtHarvest`; `HarvestSummaryRecord` upsert keyed `fieldId:cropId:yearIndex`; `assertHarvestSummaryState` in invariants. | source-verified |
| Repeatable/economical | Pass | Completion idempotency via order id and `upsertHarvestSummary`; guard paths refuse cover crops/no-price crops (`UNSELLABLE_CROP`) and untrafficable fields. | source-verified |

## Complete trace

- **Public tool/action + schema.** `harvest_field` with optional `headerId`/`mismatchOverride`/`forecastMinC`/`cylinderConcaveMm`/`fanRpm`/`groundSpeedKph`/`rotorSpeedRpm`/`sieveOpeningMm`, `zoneId`/`zones[]`, `machine_id`, `operator`, `trafficOverride`, `use: 'forage'`. `set_field_microclimate` (field_work, `'M/A/E'`) exposes `drydownRatePctPerDay` bounded 0–10 at `quotes.ts:1054–1062`.
- **Registration/availability.** `fieldWorkToolEntries` order 18–19; `TOOL_REGISTRY` unique-name assertion; phase `'M/A/E'` via `isToolAvailableInPhase`; work proposals need `activate_work_order` to bind machine/operator (`registry-work-orders.ts#maybeActivateCropWorkOrder`).
- **Handler.** `createHarvestWorkOrder` validates field/crop/zone and work-window (`field-work.ts:683`), persists settings in `effectData` via `parseHarvestSettingFields`.
- **Engine mutation.** `applyHarvestCompletion` computes `harvestMoisturePct` from persisted stand maturity ordinal + seeded weather (`crop-completion.ts#findMaturityOrdinal`, `#estimateHarvestMoisture`), applies excess-N moisture uplift, `moistureCoupledHarvestLossPct`, `harvestShatterFactor` (which calls `soybeanShatterBushelsPerAcre`), then `harvestToInventory` mints the lot. Grade from `harvestGradeForCrop`/`grainGradeAfterDrying`.
- **Scheduler/Night caller.** `engine/scheduler/index.ts#runScheduler` binds qualified machine/operator and fires completion; `scheduler/work-orders.ts#recordCompletedWorkOrder` records completion once.
- **Persisted state/invariants.** Lot `moisturePct`/`grade`/`valueCents`/`donRiskPct`/`wetHoldingHours`/`wetHoldingLimitHours` (`crop-haul.ts#wetHoldingClockAtHarvest`); `assertStateInvariants` → `assertStorageAssignments` (wet clocks paired, `unit === 'bu'`, dry lots cannot keep a clock), `assertHarvestSummaryState`.
- **Observation/alert.** `observe-views.ts#harvestExplainView` and `observability.ts#getFieldStatus`; work-window refusals `WORK_WINDOW_CLOSED` with enabling tool; `HARVEST_OUTSIDE_HORIZON` advisory for winter wheat.
- **Ledger/NAV settlement.** Harvest cost/repair postings inside completion; `upsertHarvestSummary` records `revenueCents`/`costCents`/`netCents = revenue - cost`; the sale path remains cash authority. NAV counts `inventory[].valueCents` (`scoring.ts#computeNav`, line 771).
- **Exact source symbols.** `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `#calibratedFieldDrydownRate`, `#moistureCoupledHarvestLossPct`, `#resolveAerationHumidity` (dead — F-07), `calibrated-weather.ts#CALIBRATED_DRYDOWN`, `#calibratedDrydownRatePctPerDay`, `#soybeanShatterBushelsPerAcre`, `harvest.ts#harvestGrade`, `#moistureDiscountCents`, `#harvestToInventory`, `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`.

## Caller-trust check

- Combine settings are validated and affect loss/dockage through `combineLossFromSettings`; header mismatch requires acknowledgement; frost gate needs explicit override and persists accepted risk.
- Field weather and lot truth are seeded/persisted; **except** the free `set_field_microclimate.drydownRatePctPerDay` override (F-04). This is a persisted field profile rather than a per-call label, but it is agent-written, unpriced, and directly changes the harvest-moisture settlement input. Caller RH/price are not trusted here.
- No runtime probe was run; a source-only audit can prove the override path exists but cannot prove a specific seed's terminal NAV.
