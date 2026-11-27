# Profit, invariants and repeatability — Compost windrow (`compost`)

Evidence matrix (stage 9 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| NAV includes facility | scoring-nav-helpers.ts:58-70; scoring.ts:558 | source-verified | present |
| Invariant caps use constants | invariants-extra.ts:1132-1137 | source-verified | hardcoded (Low) |
| MMP filing invariant precondition | manure-invariants.ts:203-215 | source-verified | conditional crash |
| 365-day terminal state / second season | source reasoning only | not probed | no runtime success claimed |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Compost windrow (`compost`): `MANURE_STORAGE_KINDS` (`manure-storage.ts:78-82`) lists only pit, lagoon, stockpile — **no** `compost windrow`. A windrow is produced by `buildCompostPile` (`:685-740`) from a registered facility's feedstock and bounded by `MAX_COMPOST_WINDROWS = 12` (`:96`, enforced `:706`). Turn/cure labour constants are `COMPOST_TURN_LABOUR_HOURS = 1.5` and `COMPOST_CURE_LABOUR_HOURS = 2` (`:92-94`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — profit, invariants, repeatability
- `buildCompostPile` and `turnCompost` post `costCents: 0` (`:738`, `:782`); labour hours are accumulated on the windrow (`:768-772`, `:524-528`) but never charged to cash or gated by owner hours. `applyFinishedCompost` charges `applySoilAmendment` compost at 4,200¢/acre (`soil-amendments.ts:25-34`, `:183-188`). No compost-sale outlet exists in source.
- Mass balance: one debit owner per application — synchronous `drawManureFromStorage` (`:695`) stamps `storageDrawn`, and `appliedTodayKg` skips flagged records at Night (`:424-441`), so the same kg is not debited twice. `haulsForYear` resets the 24-haul cap by `yearIndex` (`:572-579`). `manureStorageLastHerdKg` persists across the year boundary (`:539-542`).
- Invariants: `assertManureStorageState` hardcodes `12/12/24` caps (`invariants-extra.ts:1132-1137`) rather than importing the named constants, and does not reconcile windrow feedstock against facility level (Low). MMP filing invariant requires `facilityInstanceIds.length > 0` and `animalUnitCapacity > 500` (`manure-invariants.ts:203-215`); a run with an explicitly empty `compliance.manureFacilities` seam can file a receipt that the next tick rejects (source-verified conditional).
- Separate results: **technical support** — partial (live loops present, with the notice/invariant/schema gaps above); **economic viability** — not demonstrated by this source-only audit and no single seed was run.
