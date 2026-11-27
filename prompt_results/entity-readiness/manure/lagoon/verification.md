# Verification — manure lagoon

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `MANURE_STORAGE_KINDS` (`pit`/`lagoon`/`stockpile`), `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` (`lagoon: 0.8`), `registerManureFacility`, `MAX_MANURE_FACILITIES`, `MAX_MANURE_HAULS`, `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`, `drawManureFromStorage`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `manureAlerts`, `mmpCadenceView`, `MANURE_PROFILE_BANDS`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `applySoilAmendment`, `MMP_ANIMAL_UNIT_THRESHOLD`, `manureManagementStatus`, `mmpConstructionPermitFeeCents`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `sweepMmpDeadlines`, `recordConstructionReview`, `WASTE_DUTY_REGULATIONS`, `advanceWasteNightTick`, `wasteInspectionOutcome`, `pollutionLiabilityCents`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `assertManureStorageState`, `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`.

Absent as claimed/found: a `lagoon` row in `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS`; any `manureStorage` input to `manureManagementStatus` (F-01); callers of `manureReconciliation`, `manureStorageSafe`, `mmpCadenceView` (F-11); a manure bucket in `scoring.ts` (F-07); scouting exposure (F-16); a cost-basis posting in `sellBulkLot` (F-02).

## Cross-checks

- Registry uniqueness asserted (`registry.ts:452-462`); all manure/waste tools single, non-placeholder; closed schemas cover handler aliases per `input-schema-fallbacks.json`.
- All handler result codes found in `tools/tool-codes.ts`; no harness-fault conversion on guard paths.
- Night chains confirmed: `finance-system.ts:147` (storage), `finance/lending-night.ts:124` (MMP/review), `:166` (waste), `automation.ts:262` → `scheduler/index.ts:1847` (inspection).
- Source-derived figures: 18,000¢ largest overflow fine, 0.8¢/kg capacity cost, 2¢/kg catalog manure vs 1.2¢/kg provisional, 25,000¢ construction-review fee at 1,000 AU, 12/12/24 caps, 10% inspection probability with 5,000–10,000¢ manure fines.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of double-sale/double-draw paths, no lagoon-specific profitability measurement. `lat` CLI is not installed; `lat check` could not be executed. No `lat.md/` file modified.
