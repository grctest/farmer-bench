# Hauling, composting and land return — Manure management plan (`mmp`)

Evidence matrix (stage 3 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Haul mass + cash | haulManure :586-682; saleSettled :59-78 | source-verified | single posting |
| Compost constants | COMPOST_TURNS_REQUIRED=3 / CURE_DAYS=60 / FINISHED_SHARE=0.55 :88-90 | source-verified | present |
| Soil amendment delegation | applyFinishedCompost :803; soil-amendments.ts#applySoilAmendment:142 | source-verified | present |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Manure management plan (`mmp`): MMP is compliance state, not a `MANURE_STORAGE_KINDS` entry. Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`, `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`compliance.ts:503`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — haul/compost/land return
- `haulManure` (`:586-682`) validates kg ≤ `levelKg`, finite distance, ≤`MAX_MANURE_HAULS = 24` per crop year via `haulsForYear` (`:572-579`); charges freight via `elevator.ts#freightCostCents`; on `sell` credits revenue and mints an inventory lot with `saleSettled: true` (`:643-671`), which `sellBulkLot` retires as `ALREADY_SETTLED` (`tools/registry/manure.ts:59-78`) — no double cash.
- `buildCompostPile` (`:685-740`) moves `feedstockKg` into a windrow, `finishedKg = floor(feedstock × COMPOST_FINISHED_SHARE=0.55)`, `lostKg` = remainder, `feedstockSpeciesId = dominantManureSpecies(state)`. `turnCompost` (`:743-786`) requires ≥7 days between turns and `turnCount` < cured. Night cures when `turnCount ≥ COMPOST_TURNS_REQUIRED=3` and age ≥ `COMPOST_CURE_DAYS=60` (`:510-530`).
- `applyFinishedCompost` (`:789-903`) delegates to `applySoilAmendment(state, fieldId, 'compost', clock)` (`:803`), applies state-derived setback + calendar winter efficacy, computes nutrients from `windrow.feedstockSpeciesId` (`:851-857`) and writes `applyNutrients(field.soil, scaledSoil)` (`:873-883`), removing exactly that windrow (`:890`). Cost posts once from `applySoilAmendment`.
