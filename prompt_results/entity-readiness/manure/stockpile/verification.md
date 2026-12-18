# Verification record — manure stockpile

## Method and frame

- Source-first static audit of the current codebase. Read: all non-test Markdown directly under `lat.md/` (notably `environmental-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`), root `README.md` and `CHANGELOG.md`. No `plans/` or `deferred/` used for current status.
- Recorded evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks. **Not executed** — no fixed-seed dispatcher probe was authorized, and none was run.
- No tests or test commands, no full check chain, no live model/provider API. No source, test, catalog, config or `lat.md/` file was modified.
- Label key: **source-verified** = current source/doc read; **committed-artifact** = pre-existing committed file evidence; **historical** = prior audit text; **runtime-probed** = none in this audit.

## Source files inspected (exact symbols)

- `src/farmbench/engine/manure-storage.ts` — `MANURE_STORAGE_KINDS:89-93`, `COMPOST_TURNS_REQUIRED/CURE_DAYS/FINISHED_SHARE:102-104`, `MAX_MANURE_FACILITIES:111`, `MANURE_KG_PER_LOAD:115`, `ManureFacilityRecord:118-124`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY:318-324`, `manureFacilityRegistrationCostCents:327-340`, `registerManureFacility:343-391`, `herdManureKg:394-401`, `removeManureFromPool:404-440`, `manureReconciliation:447-466`, `drawManureFromStorage:472-506`, `dailyManureKg:528-536`, `appliedTodayKg:539-556`, `advanceManureStorageNight:559-701`, `daysToFull:704-722`, `MANURE_PROVISIONAL_CENTS_PER_KG:725`, `haulsForYear:733-740`, `haulManure:747-859`, `buildCompostPile:862-933`, `turnCompost:936-982`, `applyFinishedCompost:985-1153`, `MANURE_PROVISIONAL_FREEBOARD_PCT:1161`, `manureAlerts:1169-1269`, `mmpCadenceView:1290-1360`.
- `src/farmbench/engine/manure-application.ts` — `MANURE_PROFILE_BANDS:37-66`, `MANURE_PROFILES:68-97`, `isWithinProvisionalWinterManureBan:118-132`, `MANURE_WINTER_RULES:140-158`, `manureVarianceActive:182-192`, `manureWinterSpreadAssessment:204-280`, volatility bands `:282-345`, `validateManureProfile:348-384`, `validateManureApplicationRecordUnits:387-430`, `calculateManureNutrients:456-547`, `MANURE_SETBACK_M:560-564`, `MANURE_SETBACK_FT:573-579`, `manureSetbackMetres:603-629`, `manureSetbackCheck:646-703`, `manureIncorporationTiming:717-750`.
- `src/farmbench/engine/manure-management.ts` — `MMP_ANIMAL_UNIT_THRESHOLD:17`, fee constants `:19-25`, `MANURE_STORAGE_AU_PER_KG_CAPACITY:35-36`, `manureStorageAnimalUnits:45-56`, `MMP_CALIBRATED_FRAMEWORK:63-76`, `mmpCadenceWindow:98-142`, `MmpCadenceStatus:82-88`, `mmpCadenceStatus:152-180`, `manureManagementStatus:204-325`, `mmpConstructionPermitFeeCents:375-386`.
- `src/farmbench/engine/waste-system.ts` — collection cadence `:39`, `wasteCollectionDue:135-145`, `DUTY_COST_CENTS:107-119`, `wasteDutyCostCents:176-182`, `chargeWasteDuty:190-215`, `deadStockDeadlineHours:379-389`, `noticeFineCents:432-442`, `manureStorageSafe:450-466`, `advanceWasteNightTick:487-798`, `WASTE_DUTY_REGULATIONS:814-866`, `pollutionRiderPremiumCents:916-921`, `pollutionLiabilityCents:929-943`, `wasteInspectionOutcome:1079-1117`.
- `src/farmbench/engine/soil-amendments.ts#applySoilAmendment:222-377`; catalog `src/farmbench/catalog/data/products/soil_amendment.json:22-25` (compost 4,200¢/acre); `catalog/data/products/livestock.json:195-200` (manure kg price).
- Night/clock: `src/farmbench/engine/finance-system.ts#createFinanceSystem:158-193` (manure Night at `:186`); `src/farmbench/engine/finance/lending-night.ts:126, :168`; `src/farmbench/engine/finance/structure-wear-night.ts:33-46`; `src/farmbench/engine/tick.ts#runTick:83, :117`.
- Observation: `src/farmbench/engine/observe.ts#manureReadinessObservation:3847-3914`; `src/farmbench/engine/observe-views.ts:5062`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520`, `noticeEnablingTool:4562-4580`; `src/farmbench/tools/registry/field-work.ts:973-985`.
- Invariants/scoring: `src/farmbench/engine/state/invariants.ts:118, :200-201`; `state/invariants-extra.ts#assertManureStorageState:1376-1480`; `state/manure-invariants.ts#assertManureStorageMassConservation:322-364`; `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents:46-58`, `#complianceLiabilityNavValueCents:64+`.
- Tool layer: `src/farmbench/tools/registry.ts#orderedTools:133-213`, `#TOOL_BY_NAME:908`, `#providerVisibleTools:968`, `#availableToolsForState:1054-1088`, `#exportToolSchemas:1157`, `#REQUIRED_TOOL_ARGS:491-608`, `#DRY_RUN_DOMAINS:235-247`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:320-347`, `#normalizeToolArgKeys:354-394`; `src/farmbench/tools/registry/manure.ts#manureToolEntries:837-936`, `#applyManure:215-832`, `#sellBulkLot:47-174`; `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries:120-372`; `tools/registry/compliance.ts:774-798`; `tools/registry/operations.ts:70-275`.

## Caller checks performed

- Searched callers of `advanceManureStorageNight`, `advanceWasteNightTick`, `manureAlerts`, `mmpCadenceView`, `mmpCadenceStatus`, `pollutionRiderPremiumCents`, `chargeWasteDuty`, `manureStorageSafe`, `manureReconciliation`, `daysToFull`, `deadStockConditionSeverity`, `assertManureStorageMassConservation`, `manureFacilityNavValueCents`, `applySoilAmendment`.
- Duplicate registration check: `TOOL_REGISTRY` sorted with `TOOL_BY_NAME` uniqueness assertion; one `manage_manure`, one `apply_manure`, one `sell_bulk_lot`.
- Trust-boundary check: caller price/nutrient/variance/AU arguments either unread, state-derived, or echoed in `ignoredArgs` (`manure.ts:325-338, :453-460, :540-556, :829`; `manure-storage.ts:747-755`).
- Persistence check: no year-scoped reset of `herd.manureKg` or `ExtendedSystemsState.manureStorage`; haul counter scoped by `haulsForYear`.

## Limits

- No runtime probe: a static caller chain proves a helper is wired, not that a dispatcher call succeeds under seed 1. Dispatcher admission, idempotency and round-budget behavior are cited from `lat.md/tools.md` and source, not re-executed.
- No 365-day mass-balance or profitability run; economic figures are source-derived prices and fee bands only.
- Committed reference artifacts (e.g. `docs/reference/`) were not re-generated or consulted to prove current behavior.
- Prior report files in this folder were read only as historical leads; F-02 is resolved, F-01 is reopened as L-01.
