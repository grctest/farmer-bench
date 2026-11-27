# Live path versus advisory — Manure management plan (`mmp`)

Evidence matrix (stage 6 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Night callers live | finance-system.ts:147; lending-night.ts:166, :124; automation.ts:318 | source-verified | present |
| Reconciliation/safe have callers | manure-storage.ts:455/:552/:962; :947; registry/manure.ts:595 | source-verified | present (prior claim stale) |
| Helper only re-exported | public/engine.ts:622; engine-operations.ts:243 | source-verified | re-export plus live internal callers |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Manure management plan (`mmp`): MMP is compliance state, not a `MANURE_STORAGE_KINDS` entry. Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`, `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`compliance.ts:503`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — live path vs advisory
- Live: `advanceManureStorageNight` ← `finance-system.ts:147`; `advanceWasteNightTick` ← `finance/lending-night.ts:166`; `sweepMmpDeadlines` ← `finance/lending-night.ts:124`; `wasteInspectionOutcome` ← `automation.ts:318`.
- Advisory/status-only: `dailyManureKg` is read by `manage_manure action:status` and `daysToFull` only. `manureReconciliation` and `manureStorageSafe` **do** have live callers in current source (`manure-storage.ts:455`, `:552`, `:962`; `:947`; `registry/manure.ts:595`) — the prior "no production callers" claim is **historical/stale**. `mmpCadenceView` is live via `manureAlerts` (`:972`).
- No `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS` entry named `manure management plan` exists (`manure-application.ts:37-66`, `waste-system.ts:552-604`). `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement = "disabled"` (`manure-management.ts:65-78`) is verified; `file_report` handler hardcodes `+5` retention rather than importing `MMP_RECORD_RETENTION_YEARS` (`tools/registry/compliance.ts:144`).
