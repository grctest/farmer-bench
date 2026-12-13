# Stage 8 - Harvest timing: right, too early, too late

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Harvest months are [5, 6, 8, 9] - four cuts - with 20-30% field moisture, 14-16% ideal hay moisture and a
15-18% safe band. Too early means low yield and poor root reserves; too late means lodging, bloom-stage
quality loss, rain damage and a missed next cut. The moisture helpers must be consumed at settlement and
published in `get_field_status`; `alfalfaForageQuality` must degrade with delayed cutting; and a cure-window
forecast must be visible before the cutter is committed.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Harvest months | `catalog/data/crops/alfalfa.json` (`months: [5,6,8,9]`) | source-verified |
| Months are not a gate | `src/farmbench/tools/registry-work-order-harvest.ts` dated-window gate is `date_range`-only (dry bean, sugar beet, year_offset>=1) | source-verified (ALF-07) |
| Maturity gate | `registry-work-order-harvest.ts` (`stand.stage === 'mature'` for non-flower stands) | source-verified |
| Hay moisture estimate | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` for hay uses `src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct` with weather RH; ideal/safe/typical from the profile | source-verified |
| Moisture helpers live | `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `harvest.ts#drydownMoisture`, `#moistureDiscountCents` (preview/elevator) | source-verified |
| Delay degrades quality | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` (`cuttingDelayDays` penalty after 3 days, rain penalty) | source-verified |
| Rain damage source | `src/farmbench/engine/crop-completion-harvest.ts` (`rainDamagePct` from four-day precipitation) | source-verified |
| Cure forecast published | `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` supports hay but is only called for winter wheat in `observability.ts` | source-verified (ALF-04) |

## End-to-end trace

- **Public tool/action:** `harvest_field` or `create_work_order` (`mow_forage`), `get_field_status`, `manage_forage`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`.
- **Handler:** `createHarvestWorkOrder`; `applyHarvestCompletion`; `beginForageCut`.
- **Engine mutation:** stand reset per cut; windrow/lot moisture and quality.
- **Scheduler/Night caller:** scheduler; `advanceForageNight`.
- **Persisted state/invariants:** stand `cutIndex`, windrow records.
- **Observation/alert:** field status stage/forage stage; no projected hay moisture.
- **Ledger/NAV settlement:** cut lot value.

## Discrepancies

- **ALF-07 (Medium):** the harvest months are published but not enforced.
- **ALF-04 (Medium):** no cure-window forecast in field status for alfalfa.
- **ALF-01 (High):** only ~2 of the 4 documented cuts fit the season.
