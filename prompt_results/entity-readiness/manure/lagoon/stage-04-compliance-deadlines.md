# Compliance and deadlines — Manure lagoon (`lagoon`)

Evidence matrix (stage 4 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| MMP status/fees | manure-management.ts:107-216; compliance.ts:497-506 | source-verified | present |
| 1000 AU review | compliance.ts:503, :648-697 | source-verified | present |
| 7d/24-72h/14d duty cadence | waste-system.ts:27, :58-60, :33 | source-verified | constants present; duty is the waste-duty entity |
| Actionable notice for review fine | observe-alerts.ts:2301-2306 | source-verified | absent (finding) |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Manure lagoon (`lagoon`): `MANURE_STORAGE_KINDS.lagoon = { label: "Lagoon", overflowFineCents: 18_000 }` (`manure-storage.ts:78-82`); `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon = 0.8` (`:266-272`). `registerManureFacility` accepts `kind:"lagoon"` through `manage_manure action:register` (`tools/registry/manure-storage.ts:48`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — compliance/deadlines
- MMP applicability and fees: `manureManagementStatus` (`manure-management.ts:107-216`) returns `classification: 'mmp_required' | 'safo_exempt'`, fee quotes and `constructionPermitReviewRequired = effectiveAnimalUnits >= 1_000`; `animalUnitCapacity` includes `manureStorageAnimalUnits(state)` (`:139-141`, `:43-54`). `file_report` (`tools/registry/compliance.ts:450-...`) posts a single filing fee and persists an `MMP-*` receipt with `animalUnitCapacity`.
- Deadline posting: `sweepMmpDeadlines` (`compliance.ts:557-...`, called `finance/lending-night.ts:124`) posts a dated `MMP_ANNUAL_UPDATE_LATE` notice and 10% late fine once per due year via `MMP_PENALTY_PREFIX` markers; a `CONSTRUCTION_REVIEW_OVERDUE` notice + 25,000¢ fine posts once via `CONSTRUCTION_REVIEW_PENALIZED_KEY`. Waste: `advanceWasteNightTick` (`waste-system.ts:346-536`) posts dated `COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE` notices with `enablingTool` values.
- For this entity: `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) keys only swine_liquid_pit, beef_solid_feedlot, dairy_liquid_slurry, poultry_dry_litter; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552-604`) keys 11 duties and has `manure_storage`, not `lagoon`. The prompt clause "MANURE_STORAGE_KINDS/WASTE_DUTY_REGULATIONS/MANURE_PROFILE_BANDS load lagoon" is one-third accurate (**source-verified**).
- Gap: `CONSTRUCTION_REVIEW_OVERDUE`/`_REQUIRED` are absent from `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`, so that penalty has no mapped next tool at observation time even though `mmpCadenceView` has a `file_report` alert.
