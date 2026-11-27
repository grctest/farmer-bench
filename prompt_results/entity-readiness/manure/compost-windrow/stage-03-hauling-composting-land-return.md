# Hauling, composting and land return — Compost windrow (`compost`)

Evidence matrix (stage 3 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Haul mass + cash | haulManure :586-682; saleSettled :59-78 | source-verified | single posting |
| Compost constants | COMPOST_TURNS_REQUIRED=3 / CURE_DAYS=60 / FINISHED_SHARE=0.55 :88-90 | source-verified | present |
| Soil amendment delegation | applyFinishedCompost :803; soil-amendments.ts#applySoilAmendment:142 | source-verified | present |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Compost windrow (`compost`): `MANURE_STORAGE_KINDS` (`manure-storage.ts:78-82`) lists only pit, lagoon, stockpile — **no** `compost windrow`. A windrow is produced by `buildCompostPile` (`:685-740`) from a registered facility's feedstock and bounded by `MAX_COMPOST_WINDROWS = 12` (`:96`, enforced `:706`). Turn/cure labour constants are `COMPOST_TURN_LABOUR_HOURS = 1.5` and `COMPOST_CURE_LABOUR_HOURS = 2` (`:92-94`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — haul/compost/land return
- `haulManure` (`:586-682`) validates kg ≤ `levelKg`, finite distance, ≤`MAX_MANURE_HAULS = 24` per crop year via `haulsForYear` (`:572-579`); charges freight via `elevator.ts#freightCostCents`; on `sell` credits revenue and mints an inventory lot with `saleSettled: true` (`:643-671`), which `sellBulkLot` retires as `ALREADY_SETTLED` (`tools/registry/manure.ts:59-78`) — no double cash.
- `buildCompostPile` (`:685-740`) moves `feedstockKg` into a windrow, `finishedKg = floor(feedstock × COMPOST_FINISHED_SHARE=0.55)`, `lostKg` = remainder, `feedstockSpeciesId = dominantManureSpecies(state)`. `turnCompost` (`:743-786`) requires ≥7 days between turns and `turnCount` < cured. Night cures when `turnCount ≥ COMPOST_TURNS_REQUIRED=3` and age ≥ `COMPOST_CURE_DAYS=60` (`:510-530`).
- `applyFinishedCompost` (`:789-903`) delegates to `applySoilAmendment(state, fieldId, 'compost', clock)` (`:803`), applies state-derived setback + calendar winter efficacy, computes nutrients from `windrow.feedstockSpeciesId` (`:851-857`) and writes `applyNutrients(field.soil, scaledSoil)` (`:873-883`), removing exactly that windrow (`:890`). Cost posts once from `applySoilAmendment`.
