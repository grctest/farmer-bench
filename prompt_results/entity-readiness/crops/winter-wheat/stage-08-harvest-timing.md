# Stage 8: Harvest timing: right, too early, too late — winter wheat

**Stage verdict: Partially functional.** 18-23% harvest band and 12-13.5% safe band are published, but a 365-day run never reaches the offset window and the work-order gate does not enforce it.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Harvest window | catalog/data/crops/winter_wheat.json harvest Jul 5-20, year_offset=1; year_offset=1 | source-verified | catalog window and offset published to `get_field_status` |
| Moisture / loss | engine/harvest.ts#harvestToInventory / engine/harvest-moisture.ts / engine/machinery.ts#COMBINE_SETTING_WINDOWS :1353; drying.ts#drydownMoisture / #moistureDiscountCents | source-verified | `estimateFieldHarvestMoisturePct`, shrink, drydown, shatter/lodging and sprout-damage paths are live at settlement. |

## Complete end-to-end trace

- Observability emits `requiresMultiYear` and `enablingTool: 'season --days 730'` (`observability.ts:1698-1699`); the harvest-window gate covers only dry_bean/sugar_beet.
- `get_field_status` exposes a drydown forecast before the combine is booked.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

### CR-02 — Critical: Year-offset harvest cannot be reached inside a 365-day run

Evidence: `winter_wheat.json:57` sets `year_offset: 1`; Jul 5-20 converts to run days ~551-566 via `cropCalendarWindow` (`crops.ts:246-258`), and observability explicitly publishes `requiresMultiYear: runDays.endDay > 365` plus `enablingTool: 'season --days 730'` (`observability.ts:1687-1701`). The clock rolls day 365 into `yearIndex+1/day 1` (`clock.ts:122-130`), so a 365-day season terminates before the harvest window. The work-order harvest-window gate only handles dry_bean/sugar_beet (`registry-work-order-harvest.ts:171-192`).

Fix: Require a 730-day horizon whenever a field carries a `year_offset=1` crop, and add a cross-year harvest-window gate that compares absolute days (`yearIndex*365 + day`) against the offset window.

Regression (+): A 730-day fixed-seed run plants in autumn, vernalizes, harvests in year two and settles grain plus straw.

Regression (-): A 365-day run ends at yearIndex 1/day 1 with a mature stand and no grain or straw sale; this is the current default horizon.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
