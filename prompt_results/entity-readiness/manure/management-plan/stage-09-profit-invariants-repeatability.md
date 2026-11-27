# Profit, invariants and repeatability — Manure management plan (`mmp`)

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
- **Engine mutation:** entity Manure management plan (`mmp`): MMP is compliance state, not a `MANURE_STORAGE_KINDS` entry. Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`, `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`compliance.ts:503`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — profit, invariants, repeatability
- `fileManureManagementPlan` posts a single `professional_fees`/`cash` entry (`tools/registry/compliance.ts:182-189`) and `sweepMmpDeadlines` posts a dated `fines`/`cash` penalty (`compliance.ts:601-637`). `scoring-nav-helpers.ts#complianceLiabilityNavValueCents` carries filing fee exposure while records are retained. Fees and fines are costs; no revenue path exists.
- Mass balance: one debit owner per application — synchronous `drawManureFromStorage` (`:695`) stamps `storageDrawn`, and `appliedTodayKg` skips flagged records at Night (`:424-441`), so the same kg is not debited twice. `haulsForYear` resets the 24-haul cap by `yearIndex` (`:572-579`). `manureStorageLastHerdKg` persists across the year boundary (`:539-542`).
- Invariants: `assertManureStorageState` hardcodes `12/12/24` caps (`invariants-extra.ts:1132-1137`) rather than importing the named constants, and does not reconcile windrow feedstock against facility level (Low). MMP filing invariant requires `facilityInstanceIds.length > 0` and `animalUnitCapacity > 500` (`manure-invariants.ts:203-215`); a run with an explicitly empty `compliance.manureFacilities` seam can file a receipt that the next tick rejects (source-verified conditional).
- Separate results: **technical support** — partial (live loops present, with the notice/invariant/schema gaps above); **economic viability** — not demonstrated by this source-only audit and no single seed was run.
