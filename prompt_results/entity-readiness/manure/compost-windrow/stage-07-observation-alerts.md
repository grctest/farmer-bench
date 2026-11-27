# Observation and alerts — Compost windrow (`compost`)

Evidence matrix (stage 7 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| manureAlerts live | manure-storage.ts:919; observe-views.ts:2889 | source-verified | present |
| mmpCadenceView/wasteCollectionDue live | manure-storage.ts:972, :1025; waste-system.ts:110 | source-verified | present |
| Notice→tool map | observe-alerts.ts:2301-2306 | source-verified | partial (construction unmapped) |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Compost windrow (`compost`): `MANURE_STORAGE_KINDS` (`manure-storage.ts:78-82`) lists only pit, lagoon, stockpile — **no** `compost windrow`. A windrow is produced by `buildCompostPile` (`:685-740`) from a registered facility's feedstock and bounded by `MAX_COMPOST_WINDROWS = 12` (`:96`, enforced `:706`). Turn/cure labour constants are `COMPOST_TURN_LABOUR_HOURS = 1.5` and `COMPOST_CURE_LABOUR_HOURS = 2` (`:92-94`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — observation/alerts
- `manureAlerts` emits `manure:full:*`, `manure:unsafe_freeboard:*`, `manure:reconciliation`, `manure:mmp_overdue` (enabling `file_report`), `manure:cured:*`, `manure:turn_due:*` with severity and enabling tool (`manure-storage.ts:919-1006`), joined into `buildObservation` at `observe-views.ts:2889`.
- Notice mapping: `MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`, `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE/WASTE_INSPECTION → get_waste_status` (`observe-alerts.ts:2301-2306`). Construction-review codes are unmapped.
- `manage_manure action:status` publishes `dailyGenerationKg`, `generationEstimator`, `nightFillKg`, `nightFillEstimator`, facilities, windrows, haul count and alert ids (`registry/manure-storage.ts:70-103`). No scouting surface reads `manureStorage`.
