# Failure modes and recovery — Manure stockpile (`stockpile`)

Evidence matrix (stage 8 of 9). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Specific non-destructive rejects | manure-storage.ts:298-317, :600-617; registry/manure.ts:214-283 | source-verified | present |
| Caller-forged values ignored | registry/manure.ts:325-330, :455-472, :517-531 | source-verified | present |
| Expired dead-stock deadline poster | waste-system.ts#deadStockDeadlineHours | source-verified | no live poster found |

- **Public tool/action + schema:** `manage_manure` (`tools/registry/manure-storage.ts:27-205`), single registered entry, domain `field_work`, phase `M/A/E`, no hand-written `inputSchema` → generated from `input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME` (`tools/registry.ts:590-605`); `TOOL_REGISTRY` uniqueness asserted (`:635-644`), `providerVisibleTools()` excludes placeholders only (`:736-738`), `exportToolSchemas()` emits it (`:802-859`). `apply_manure` and `sell_bulk_lot` are separate `manureToolEntries` (`tools/registry/manure.ts:730-755`).
- **Registration/availability:** `order 19.1`; `availableToolsForState` filters by phase through `toolsForPhase` and optional `available`/`prerequisite` predicates (`tools/registry.ts:714-733`). `manage_manure` declares neither, so it is reachable in M/A/E whenever the phase is open. No hidden caller-forged capability was found.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates via `validateToolArgs` and normalizes via `normalizeToolArgKeys` (`runner/dispatcher.ts:1218`, `:1436`); `manage_manure` switches on `action`/`verb` → register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:44-201`).
- **Engine mutation:** entity Manure stockpile (`stockpile`): `MANURE_STORAGE_KINDS.stockpile = { label: "Solid stockpile", overflowFineCents: 8_000 }` (`manure-storage.ts:78-82`); `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` (`:266-272`) — the cheapest capacity and the smallest overflow fine among the three kinds. `registerManureFacility` accepts `kind:"stockpile"` (`tools/registry/manure-storage.ts:48`).
- **Night/scheduler:** `advanceManureStorageNight` is called from `createFinanceSystem` only on `phase === 'night'` (`finance-system.ts:97-148`, call at `:147`); waste penalties via `advanceWasteNightTick` from `finance/lending-night.ts:166`; MMP via `sweepMmpDeadlines` from `finance/lending-night.ts:124`.
- **Persisted state/invariants:** `extendedSystems.manureStorage` (facilities/windrows/hauls), `manureStorageLastHerdKg`, `compliance.manureApplicationRecords`, `programsState.applications` markers. `assertStateInvariants` (`state/invariants.ts:104-179`) calls `assertManureStorageState` (`:163`), `assertWasteState` (`:149`), `assertManureApplicationRecords` (`:432`), `assertManureManagementPlanState` (`:455`).
- **Observation/alert:** `manureAlerts` (`manure-storage.ts:919-1006`) joined into `buildObservation` via `observe-views.ts:2889`; notice-code → enabling tool map at `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306`.
- **Ledger/NAV settlement:** `pay`/`postLedgerEntry` debit expense and credit `cash` (`ledger.ts:141-199`, `accountBalanceCents` `:203-220`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) into `structures` (`scoring.ts:558-565`); compliance fee exposure via `complianceLiabilityNavValueCents` (`:81-88`).
- **Evidence class:** source-verified throughout; no runtime probe run.

## Stage-specific trace — failure modes/recovery
- Overflow: specific code `MANURE_OVERFLOW` notice, 8,000 fine/night where applicable; recovers by `manage_manure action:haul|pile` reducing `levelKg` (`manure-storage.ts:461-489`, `:586-740`). No cash/nutrient mint on rejection paths (all return original `state`).
- Missed collection / spill / notice: dated notices with `enablingTool` (`waste-system.ts:370-522`), one marker per crop year; recover via `collect_waste`/`contain_spill`/`file_report`. Dead-stock deadline `deadStockDeadlineHours` (`:239-249`) and `deadStockCompliance` (`:252-260`) are deterministic helpers; no live deadline-posting caller was found for expired dead stock (**source-verified absent**).
- Setback breach / winter ban: committable with efficacy cut + `recordViolation`, not a destructive rejection (`tools/registry/manure.ts:473-620`). Insufficient spreader capacity: `acres > field.acres → CAPACITY_EXCEEDED` (`:254-267`); kg > `levelKg → INSUFFICIENT_INVENTORY` (`:603-605`). Caller-forged nutrient: values recomputed from state/catalog; caller `waterClass`, capacity, DNR variance, price are ignored and echoed (`manure.ts:315-330`, `:455-472`, `:517-531`; `registry/manure.ts:119-137`).
