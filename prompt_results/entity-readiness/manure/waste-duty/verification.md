# Verification — waste duty

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `WASTE_COLLECTION_INTERVAL_DAYS`, `WASTE_SPILL_BASE_PENALTY_CENTS`, `NOTICE_TO_COMPLY_DAYS`, `SPILL_RESPONSE_HOURS`, `DEAD_STOCK_DEADLINE_MIN_HOURS`, `DEAD_STOCK_DEADLINE_MAX_HOURS`, `WASTE_DUTY_KINDS` (11), `WASTE_DUTY_REGULATIONS`, `wasteDutyCostCents`, `wasteDutyTotalCents`, `wasteCollectionDue`, `collectionMissed`, `spillPenaltyCents`, `spillReportable`, `spillResponseMet`, `deadStockDeadlineHours`, `deadStockCompliance`, `noticeFineCents`, `noticeToComplyDeadline`, `noticeToComplyPassed`, `manureStorageSafe`, `POLLUTION_RIDER_DEFAULT_CAP_CENTS`, `pollutionLiabilityCents`, `wasteInspectionOutcome`, `advanceWasteNightTick`, `assertWasteState`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `get_waste_status`, `collect_waste`, `record_spill`, `contain_spill`, `get_spill_status`, `apply_manure`, `sell_bulk_lot`.

Absent as claimed/found: a `waste duty` key in `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS`; production callers of `wasteDutyCostCents`, `wasteDutyTotalCents`, `noticeFineCents`, `noticeToComplyDeadline/Passed` (F-14); a live `riderActive:true` path (F-17); enabling tools for waste penalty notices (F-09); waste scouting (F-16); a waste NAV bucket (F-07).

## Cross-checks

- Registry uniqueness asserted (`registry.ts:452-462`); five waste tools single, non-placeholder; closed schemas include `collectionDay`, `collected`, `quantity`, `inventoryLotId`, `qty`.
- Guard codes (`NOT_COLLECTED`, `VALIDATION_ERROR`, `UNKNOWN_ID`, `SALE_REQUIRES_LIEN_RELEASE`) present in `tools/tool-codes.ts`.
- Both named live callers confirmed: `finance/lending-night.ts:59,166` → `advanceWasteNightTick`; `engine/automation.ts:37,262` → `wasteInspectionOutcome` → `scheduler/index.ts:1847`.
- Source-derived figures: 7-day cadence, 24–72 h dead-stock window, 14-day notice-to-comply, 24 h spill response, 500¢/spill-unit base, 8,000¢ `manure_storage` duty cost, 11 duty kinds, 0¢ rider cap, inspection liability capped at cash, 3-duty inspection sample.

## Not established

No fixed-seed dispatcher run, no second-year waste-duty measurement, no probe of the notice fine or rider paths, no waste-specific profitability measurement. `lat` CLI not installed; `lat check` could not be executed. No `lat.md/` file modified.
