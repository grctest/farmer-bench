# Verification — manure pit

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider. Labels: **source-verified** (current source), **committed-artifact** (dated repo/design artifact), **historical** (prior audits, not used for current status), **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `MANURE_STORAGE_KINDS`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `manureFacilityRegistrationCostCents`, `registerManureFacility`, `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`, `herdManureKg`, `dailyManureKg`, `manureReconciliation`, `drawManureFromStorage`, `advanceManureStorageNight`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `manureAlerts`, `mmpCadenceView`, `mmpOverduePenaltyCents`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `MANURE_PROFILE_BANDS`, `applySoilAmendment`, `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_CENTS_PER_AU`, `manureManagementStatus`, `manureManagementAnnualFeeCents`, `sweepMmpDeadlines`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `WASTE_DUTY_REGULATIONS`, `WASTE_SPILL_BASE_PENALTY_CENTS`, `advanceWasteNightTick`, `wasteInspectionOutcome`, `pollutionLiabilityCents`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `assertManureStorageState`, `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`, `get_manure_applications`.

Absent as claimed/found (recorded as findings): a `pit` key in `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS` (F-06/nature note); a `manureStorage` read in `manure-management.ts` (F-01); callers of `manureReconciliation`, `manureStorageSafe`, `mmpCadenceView`, `mmpOverduePenaltyCents` (F-11); a manure/waste bucket in `scoring.ts` (F-07); scouting exposure of facility state (F-16); a cost-basis posting in `sellBulkLot` (F-02).

## Cross-checks

- `TOOL_REGISTRY` uniqueness is asserted at construction (`registry.ts:452-462`); the six manure/waste tools are single registrations, none marked placeholder.
- Closed schemas expose every handler alias checked: `manage_manure` (`action`, `verb`, `facilityId`, `facility_id`, `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`); `apply_manure` (field/herd/manure kg/method plus all setback/winter aliases); `sell_bulk_lot` (`inventoryLotId`, `lotId`, `qty`, `quantityKg`, `quantity`) via `COMMON_TOOL_ARG_KEYS`.
- All handler rejection codes are present in `tools/tool-codes.ts`; no unregistered code path in the manure/waste handlers.
- Three-part trace verified: `finance-system.ts:147` → `advanceManureStorageNight`; `lending-night.ts:124` → `sweepMmpDeadlines`; `lending-night.ts:166` → `advanceWasteNightTick`; `automation.ts:262` → `wasteInspectionOutcome` → `scheduler/index.ts:1847`.
- `postLedgerEntry` returns only the ledger; handlers recompute `finance.cashCents` via `accountBalanceCents`, so no double subtraction on the filing path.
- Source-derived numbers only: pit 12,000¢ overflow fine, 1.2¢/kg capacity cost (highest), catalog manure 2¢/kg vs 1.2¢/kg provisional, 12/12/24 record caps, 10% inspection probability with 5,000–10,000¢ manure fines.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of the double-sell or double-draw paths, and no proof that a pit registration can be economically recovered within 365 days. `lat` CLI is not installed in this environment, so `lat check` could not be executed; no `lat.md/` file was modified by this audit.
