# Verification — manure stockpile

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `MANURE_STORAGE_KINDS` (`stockpile: 8_000`), `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` (`stockpile: 0.4`), `registerManureFacility`, `MAX_MANURE_FACILITIES`, `MAX_MANURE_HAULS`, `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`, `drawManureFromStorage`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `manureAlerts`, `mmpCadenceView`, `MANURE_PROFILE_BANDS`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `applySoilAmendment`, `MMP_ANIMAL_UNIT_THRESHOLD`, `manureManagementStatus`, `WASTE_DUTY_REGULATIONS`, `advanceWasteNightTick`, `wasteInspectionOutcome`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `assertManureStorageState`, `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`.

Absent as claimed/found: a `stockpile` row in `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS`; a stockpile-bound deadline or scouting read (F-01/F-16); callers of `manureReconciliation`, `manureStorageSafe`, `mmpCadenceView` (F-11); a manure bucket in `scoring.ts` (F-07); a cost-basis posting in `sellBulkLot` (F-02).

## Cross-checks

- Registry uniqueness asserted (`registry.ts:452-462`); closed schemas cover handler aliases (`input-schema-fallbacks.json`).
- Manure/waste result codes present in `tools/tool-codes.ts`; guard paths are domain rejections.
- Night chains: `finance-system.ts:147`, `finance/lending-night.ts:124,166`, `automation.ts:262` → `scheduler/index.ts:1847`.
- Source-derived figures: 8,000¢ smallest overflow fine, 0.4¢/kg cheapest capacity, 2¢/kg catalog vs 1.2¢/kg provisional manure, 30/30/90 m and 200/50/800 ft setbacks, 12/12/24 caps, 10% inspection probability with 5,000–10,000¢ manure fines.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of double-sale/double-draw paths, no stockpile-specific profitability measurement. `lat` CLI not installed; `lat check` could not be executed. No `lat.md/` file modified.
