# Identity and registration — Waste duty (`duty`)

Evidence matrix (stage 1 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Registry entry for kind | `WASTE_DUTY_KINDS` has exactly 11 kinds (`waste-system.ts:63-89`); `WASTE_DUTY_REGULATIONS` maps all 11 (`:552-604`); `WASTE_SPILL_BASE_PENALTY_CENTS ... | source-verified | absent (finding) |
| Capacity bound `MAX_MANURE_FACILITIES=12` | manure-storage.ts:95, :312 | source-verified | present |
| Profile/duty tables name entity | manure-application.ts:37-66; waste-system.ts:552-604 | source-verified | s`, so rider absorption is not exercised in the live path (**source-verified**). |
| Read surface | tools/registry/manure-storage.ts:70-103; compliance.ts:665; operations.ts:71 | source-verified | status/MMP/waste present; scouting absent |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Waste duty (`duty`): `WASTE_DUTY_KINDS` has exactly 11 kinds (`waste-system.ts:63-89`); `WASTE_DUTY_REGULATIONS` maps all 11 (`:552-604`); `WASTE_SPILL_BASE_PENALTY_CENTS = 500` (`:30`); `WASTE_COLLECTION_INTERVAL_DAYS = 7` (`:27`), `DEAD_STOCK_DEADLINE_MIN_HOURS = 24` / `_MAX_HOURS = 72` (`:58-60`), `NOTICE_TO_COMPLY_DAYS = 14` (`:33`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — identity
- `registerManureFacility` (`manure-storage.ts:291-338`) rejects duplicate id (`ALREADY_CONTAINED`), >`MAX_MANURE_FACILITIES = 12` (`RECORD_CAP_EXCEEDED`), non-finite capacity <1 (`VALIDATION_ERROR`) and insufficient cash (`INSUFFICIENT_FUNDS`). Registered record: `{id, kind, capacityKg, levelKg:0, conditionPct:100}`.
- `get_mmp_status` (`tools/registry/compliance.ts:665-685`) projects `manureManagementStatus`; `get_waste_status` (`tools/registry/operations.ts:71`) and scouting do **not** read `manureStorage` (**source-verified**: no `manureStorage` reference in any `scout*` tool). `manage_manure action:status` is the facility read surface.
- There is no single registry entry named `waste duty`; the entity is a family of 11 duty kinds. `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` (`:648`) and the only live `wasteInspectionOutcome` caller (`automation.ts:318-325`) passes no `riderActive`/`riderCapCents`, so rider absorption is not exercised in the live path (**source-verified**).
