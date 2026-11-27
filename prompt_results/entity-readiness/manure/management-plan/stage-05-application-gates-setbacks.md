# Application gates and setbacks — Manure management plan (`mmp`)

Evidence matrix (stage 5 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Setback 30/30/90 m; 200/50/800 ft | manure-application.ts:560-579, :630-687 | source-verified | present |
| Winter assessment + state variance | manure-application.ts:205-281, :183-193; registry/manure.ts:461 | source-verified | present |
| Field state changes + violation | registry/manure.ts:473-620, :678-686 | source-verified | present (risk-priced, not blocked) |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Manure management plan (`mmp`): MMP is compliance state, not a `MANURE_STORAGE_KINDS` entry. Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`, `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`compliance.ts:503`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — application gates/setbacks
- `apply_manure` (`tools/registry/manure.ts:206-726`) derives water class/mitigation from **field state**, echoes caller flags as `ignoredArgs` (`:325-330`, `:456-460`, `:517-531`), derives animal units from `manureManagementStatus` (`:318-324`), and uses a state-issued `emergencyDnrVariance` via `manureVarianceActive` (`:461-472`).
- `manureSetbackCheck` (`manure-application.ts:630-687`) uses `MANURE_SETBACK_M` water 30 m / well 30 m / house 90 m (`:560-564`) and `MANURE_SETBACK_FT` 200/50/800 ft (`:573-579`, `:587-613`). `manureWinterSpreadAssessment` (`:205-281`) and `manureIncorporationTiming` (`:701-724`) cut efficacy.
- Gate semantics are **"free will with fines"** (`manure.ts:430-432`, `:512-516`): breaches do not block the work order; they cut efficacy and call `recordViolation` (`:473-620`), and write `applyNutrients(field.soil, scaled.soilApplication)` (`:678-686`). The field nutrient state genuinely changes; caller cannot forge the nutrient value (computed from state/catalog at `:400-417`). So "gate" means risk-price + violation, not hard refusal — a material nuance for Manure management plan (`mmp`).
