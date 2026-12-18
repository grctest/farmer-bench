# Stage 1: Identity, catalog and acquisition

**Stage verdict: Fully functional** — evidence class **source-verified** (catalog row is **committed-artifact**); no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `planter_16row` row, one `buy_machine`/`lease_machine` entry, one registry name index that throws on duplicates |
| Reachable | PASS | T2 gate `machineTierAllowedFor`; cash/owner-hours/lead-honesty checks all state-derived |
| Executed | PASS | handler → `buyMachine` → `applyEffects` ledger → machine mint; once-key replay guard |
| Effective | PASS | cash debited once, machine record created with condition/hours/basis, activation after lead |
| Observable and recoverable | PASS | `get_machinery_status` publishes lead/delivery/price; specific `TIER_NOT_QUALIFIED`, `USED_UNAVAILABLE`, `LEAD_TIME_EXCEEDS_HORIZON` codes |
| Settled and durable | PASS | ledger `equipment`/`cash` pair, NAV from `resaleValueCents`, invariants at post-invoke |
| Repeatable and economical | NOT VERIFIED | no seed executed; used-basis economics finding below |

## Complete trace

- **Public tool/action and schema.** `buy_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, order 44, domain `machinery`, phase `M/A/E`, action `buy`) reads `equipmentId`, optional `used`, `factoryOptions`/options aliases, `machineId` (ignored), `recommendationId` (alias admitted by `input-schema-fallbacks.ts#fallbackArgKeysFor`, line 1371), `financed`. `lease_machine` (order 68) reads `equipmentId`, `months`, options. `get_machinery_status` (order 43) is the read.
- **Registration / availability.** `TOOL_REGISTRY` assembles `machineryToolEntries`; `TOOL_BY_NAME` throws on duplicate names at construction; `providerVisibleTools`/`availableToolsForState` phase-filter to `M/A/E`. No placeholder/shadow registration for these verbs.
- **Handler.** `buy_machine` resolves the catalog row from `context.catalog.equipment.machines`, checks `machineTierAllowedFor(state, 'T2')` → `TIER_NOT_QUALIFIED` with enabling tool `manage_workforce certify equipment_training` (lines 853–865). `machineTierAllowedFor` admits T2 only via persisted `operatorQualifiedTiers` (no writer in `src/`) or an employed worker holding `equipment_training` (`equipment-acquisition.ts`, lines 33–45) — a real, seeded exam path (`workforce.ts#attemptCertification`).
- **Mutation.** `used = true` → price 3,412,500¢, condition `USED_MACHINE_CONDITION = 58`, 2,000 engine hours, `leadTimeDays = 0`; new → 6,500,000¢, condition 100, `equipmentLeadTimeDays = 21` (catalog `lead_time_days`). `fullConditionBasisCents` = new list price for used, `costCents` for new (lines 1162–1195). Cash/equipment ledger pair posts once (lines 1250–1267) and `buyMachine` appends the machine with `cashAlreadyPosted: true` (`equipment-acquisition.ts#buyMachine`, lines 48–75). Owner hours 0.25 charged (line 1046, 1271–1279). Idempotency: `equipment_order:` marker + `nextMachineId` prevent double-mint (lines 902–957). `LEAD_TIME_EXCEEDS_HORIZON` refuses an order that cannot deliver inside 365 days (lines 970–985); leased machines get `leased: true`, expiry stamps and `resaleValueCents: 0` (lines 1858–1871).
- **Scheduler / Night.** Delivered flag uses `machineDelivered(machine, clock)` from `availableYearIndex/Day`; `repossessExpiredLeases` removes leased units at expiry (`machinery-system.ts`, lines 1618–1656), so a lease never becomes a free permanent asset — it is barred from auction (`machinery-auction.ts`, line 50).
- **Persisted state and invariants.** Machine fields: `fullConditionValueCents`, `purchaseCostCents`, `condition`, `engineHours`, `lastServiceEngineHours`, `leadTimeDays`, `availableYearIndex/Day`, `calibrationDays` (buy path only — see stage 4). `assertStateInvariants` runs post-invoke (`runner/dispatcher.ts`) and at `runTick` (`tick.ts:117`).
- **Observation / alert.** `get_machinery_status` publishes `workingWidthM = 12.2`, `workingSpeedKph = null`, `acresPerHour = 9`, dealer prices, lead times (lines 643–687); rejection codes carry enabling tools.
- **Ledger / NAV.** Ledger `equipment` debit / `cash` credit of `costCents`; NAV counts `machine.resaleValueCents` (`scoring.ts#computeNav`, lines 780–784).
- **Exact symbols / evidence.** `catalog/equipment.ts#parseEquipmentCatalog` (unique id, operation coverage, tractor power), `data/equipment.json` row (price/lead/power/width/rate — committed-artifact), `machinery.ts#equipmentLeadTimeDays`/`#USED_MACHINE_CONDITION`, `equipment-acquisition.ts#buyMachine`/`#machineTierAllowedFor`. **Source-verified.**

## Entity-specific checks

- Catalog ID resolves **once**: duplicate-ID throw in `parseEquipmentCatalog` (lines 197–204); `EQUIPMENT_OPERATIONS` contains `plant` (line 11) and the row's `capabilities: ["plant"]`.
- Prices 6,500,000 / 3,412,500 / 146,250 and 21-day lead read directly from the committed row (lines 128–137).
- T2 gate is live and non-bypassable by caller args; certification path is reachable via a hired, employed worker.
- Caveat (finding `PL16-USED-BASIS`, Medium): the used unit's minted NAV is ~1,413,750¢ against 3,412,500¢ paid (stage 10). Does not block acquisition wiring.

## Findings

- `PL16-USED-BASIS` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
