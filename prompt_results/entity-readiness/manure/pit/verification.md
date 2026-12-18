# Verification record — manure pit (`pit`)

## Method and frame

- Source-first static audit of current `src/` and the permitted `lat.md/` docs, root `README.md` and `CHANGELOG.md`; no `plans/` or `deferred/` used for status.
- Evidence frame **recorded, not executed**: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon, four-phase clock.
- **No `bun test`, no full check chain, no live model provider, no dispatcher probe.** Runtime behavior was not re-probed. No claim below is `runtime-probed`.
- Label legend: **source-verified** = read from current file/symbol; **historical** = prior report lead only; **committed-artifact** = dated repo artifact, not proof of today's behavior.

## Design docs read (intent)

`lat.md/environmental-systems.md` (Manure storage/valorization, Manure management/application, Waste handling, Night-bound inspection), `lat.md/compliance-trade.md` (filings, sweep, requirement list), `lat.md/finance-night.md` (composer order, Night wiring, settlement trust), `lat.md/scoring.md` (NAV buckets, no double count), `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` (Land and manure), `lat.md/tools.md`, `README.md`, `CHANGELOG.md`. Non-test `lat.md/**` index was enumerated; `lat.md/tests/**` and `lat.md/.cache/**` excluded.

## Source files and symbols inspected

| File | Symbols / lines confirmed |
|---|---|
| `src/farmbench/engine/manure-storage.ts` | `MANURE_STORAGE_KINDS` `:89-93` (pit 12,000c fine); `COMPOST_TURNS_REQUIRED/CURE_DAYS/FINISHED_SHARE` `:102-104`; caps `:111-113`; `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:318-324` (pit 1.2); `manureFacilityRegistrationCostCents` `:327-340`; `registerManureFacility` `:343-391`; `herdManureKg` `:393-401`; `removeManureFromPool` `:403-440`; `manureReconciliation` `:447-466`; `drawManureFromStorage` `:472-506`; `dailyManureKg` `:528-536`; `appliedTodayKg` `:539-556`; `advanceManureStorageNight` `:559-701`; `daysToFull` `:703-722`; `haulsForYear` `:733-740`; `haulManure` `:747-859`; `buildCompostPile` `:862-933`; `turnCompost` `:936-982`; `applyFinishedCompost` `:985-1153`; `MANURE_PROVISIONAL_FREEBOARD_PCT` `:1161`; `manureAlerts` `:1169-1269`; `MmpCadenceView`/`mmpCadenceView` `:1272-1360`; `mmpOverduePenaltyCents` `:1363-1368`. |
| `src/farmbench/engine/finance-system.ts` | `advanceManureStorageNight` import `:48`, call `:186`; `structuresWearNight` `:161`. |
| `src/farmbench/engine/manure-management.ts` | `MMP_ANIMAL_UNIT_THRESHOLD` `:17`, `MMP_INITIAL_FILING_FEE_CENTS` `:19`, fee band `:21-25`, `MANURE_STORAGE_AU_PER_KG_CAPACITY` `:35-36`, `manureStorageAnimalUnits` `:45-56`, `mmpCadenceWindow` `:98-142`, `mmpApplicable` `:144-146`, `mmpCadenceStatus` `:152-180` (called `:269`), `manureManagementStatus` `:204-325`, `manureManagementAnnualFeeCents` `:328-341`, due-years `:344-357`. |
| `src/farmbench/engine/waste-system.ts` | `wasteCollectionDue` `:135-145`, `wasteDutyCostCents` `:176-182`, `chargeWasteDuty` `:190-215`, `deadStockDeadlineHours` `:379-389`, `manureStorageSafe` `:450-466`, `advanceWasteNightTick` `:487-798`, `WASTE_DUTY_REGULATIONS` `:814-866`, `pollutionLiabilityCents` `:929-943`. |
| `src/farmbench/engine/manure-application.ts` | `MANURE_PROFILE_BANDS` `:37-66` (application profiles, not storage kinds), `MANURE_PROFILES` `:68-97`, `manureVarianceActive` `:182-192`, `manureWinterSpreadAssessment` `:204-280`, `calculateManureNutrients` `:456-547`, `MANURE_SETBACK_M` `:560-564`, `MANURE_SETBACK_FT` `:573-579`, `manureSetbackMetres` `:603-629`, `manureSetbackCheck` `:646-703`, `manureIncorporationTiming` `:717-750`. |
| `src/farmbench/engine/soil-amendments.ts` | `AMENDMENT_PROFILES.compost` `:29-37` (4,200c/acre), `applySoilAmendment` `:222-377` (paid record only; no direct N/P/K write). |
| `src/farmbench/engine/compliance.ts` | grace/penalty constants `:564-583`, `recordConstructionReview` `:610-620`, `sweepMmpDeadlines` `:628-...`, `complianceRequirements` mmp rows `:997-1010`. |
| `src/farmbench/engine/finance/lending-night.ts` | `sweepMmpDeadlines` call `:126`, `advanceWasteNightTick` call `:168`. |
| `src/farmbench/engine/observe.ts` | `manureReadinessObservation` `:3847-3950` (storage `:3887-3901`, daysToFull `:3897`). |
| `src/farmbench/engine/observe-views.ts` | `manureAlerts` spread `:5062`. |
| `src/farmbench/engine/observe-alerts.ts` | manure/waste notice→tool map `:4512-4521`, `noticeEnablingTool` `:4562-4581`. |
| `src/farmbench/engine/scoring-nav-helpers.ts` | `manureFacilityNavValueCents` `:46-58`, `complianceLiabilityNavValueCents` `:64-74`. |
| `src/farmbench/engine/finance/structure-wear-night.ts` | facility condition decay `:33-46`. |
| `src/farmbench/engine/state/invariants.ts` | `assertStateInvariants` `:127`; manure calls `:200-201`, `:652`, `:675`. |
| `src/farmbench/engine/state/manure-invariants.ts` | application-record validation `:27-125`, MMP plan validation `:128-320`, mass conservation `:322-375` (imported caps `:7-11`). |
| `src/farmbench/engine/state/invariants-extra.ts` | `assertManureStorageState` `:1376-...` (caps `:1397-1404`, marks `:1419-1426`), variance validation `:2983-3004`. |
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY` `:844-905`, name uniqueness `:907-917`, `isAgentAdmitted` `:962-964`, `providerVisibleTools` `:968-970`, `toolsForPhase` `:1037-1039`, `availableToolsForState` `:1054-1088`, `exportToolSchemas` `:1157-...`, `aliasExpandedSchema` `:416-432`. |
| `src/farmbench/tools/registry-types.ts` | `isToolAvailableInPhase` `:152-163`, `TOOL_ARG_ALIASES` `:270-347`, `normalizeToolArgKeys` `:354-...`. |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool` `:944-966`, dispatch/admission `:997-1326`, normalize+validate `:1361-1381`. |
| `src/farmbench/runner/tool-validation.ts` | `validateToolArgs` `:252-327`. |
| `src/farmbench/tools/registry/manure-storage.ts` | `manage_manure` schema `:36-48`, entry `:120-372` (status `:210-259`, haul/sell `:261-301`, apply `:344-365`). |
| `src/farmbench/tools/registry/manure.ts` | `sellBulkLot` `:47-174`, `applyManure` `:216-832`, `manureToolEntries` `:837-936`. |
| `src/farmbench/tools/registry/compliance.ts` | `fileManureManagementPlan` `:65-...`, `file_report` `:483-549`, `get_mmp_status` `:777-798`. |
| `src/farmbench/tools/registry/operations.ts` | `get_waste_status` `:74-...`, `collect_waste` `:226`, `contain_spill` `:356`. |
| `src/farmbench/tools/input-schema-fallbacks.json` | `manage_manure` and `apply_manure` argument rows (alias coverage). |

## Call-graph confirmations (prompt §4 / §5)

- `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`: confirmed; `manage_manure` is a single admitted entry, uniqueness asserted, no placeholder. **source-verified.**
- `MANURE_STORAGE_KINDS.pit` priced and bounded; `MAX_*` cap constants imported by both invariant modules (prior cap-drift finding resolved). **source-verified.**
- `advanceManureStorageNight` live from `finance-system.ts:186`; single generation authority `manureReconciliation().fillKg`; `dailyManureKg` labelled estimator. **source-verified.**
- `manureStorageSafe` live caller in `manure-storage.ts#manureAlerts` (`:1200`) and in the spread tool (`:619`); `manureReconciliation` supplies generation and pooled draw. **source-verified.**
- `applySoilAmendment` records/pays the amendment; it does **not** itself write N/P/K, so `applyFinishedCompost`'s separate efficacy-scaled `applyNutrients` is not a double application. **source-verified.**
- `sweepMmpDeadlines` and `advanceWasteNightTick` live from `finance/lending-night.ts:126,168`; notice codes map to registered enabling tools. **source-verified.**
- **Negative confirmation:** no assignment to `extendedSystems.manureVariances` anywhere in `src/` — basis for H-01. Search covered `manureVariances` and `emergency_dnr_variance` across engine, tools, scenario and catalog JSON. **source-verified.**

## Not verified / limits

- No dispatcher probe, no fixed-seed 365-day run, no test command: no success path is `runtime-probed`.
- Mass balance across a real year boundary and second-season repeatability are supported by static stamp/ordinal evidence only.
- No economic profitability figure for `pit` is asserted; source-derived costs/fees are arithmetic, not settlement evidence.
- Dated `CHANGELOG.md:151` remediation entry is **committed-artifact** only; current findings were re-derived from `src/`.

## Findings index

- Open: H-01 (High), L-01 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).
- Resolved since prior audit: prior F-01 (cap drift) and F-02 (days-to-full readout) — see README and findings.
