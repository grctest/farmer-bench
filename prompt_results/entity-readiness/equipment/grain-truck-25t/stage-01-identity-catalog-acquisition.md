# Stage 1 — Identity, catalog and acquisition (`grain_truck_25t`)

Verdict: **Partially functional**. The catalog identity, tier, operations and all three prices plus the 7-day lead and used-mint path are real and source-wired; the observable/read surface omits the 25-short-ton payload and the buy/lease schemas omit the factory-option arguments their handlers read.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `grain_truck_25t`, `Grain truck + trailer (25 short tons)`, kind `truck`, tier `T1`, payload_tons 25, 0.35 L/km, 300 L, 7-day lead | Confirmed | source-verified (catalog row is committed-artifact) | `catalog/data/equipment.json:248-268` | Exposed |
| `EQUIPMENT_OPERATIONS` lists `haul`, `unload_grain`, `transport_machine`; `Machine.kind` admits `truck` | Confirmed | source-verified | `catalog/equipment.ts:8-29`, `:38-56`, `:87-125` | Exposed |
| `parseEquipmentCatalog` loads once, rejects duplicate machine IDs, `validateMachine` admits the unit | Confirmed | source-verified | `catalog/equipment.ts:164-197`, `:200-221` | Exposed |
| Starting fleet entry condition 60 / 6500 h / 2,200,000¢ | Confirmed | source-verified | `catalog/data/equipment.json:919-923`; `scenario.ts:346-372` | Reachable |
| New 4,000,000¢ / used 2,100,000¢ / lease 90,000¢ per month from catalog | Confirmed | source-verified | `catalog/data/equipment.json:261-263`; `tools/registry/machinery.ts:352-354`, `:705-725` | Effective |
| 7-day lead; used delivers immediately; caller cannot forge availability | Confirmed | source-verified | `engine/machinery.ts:348-365`, `:379-398`; `tools/registry/machinery.ts:355`, `:426-460` | Effective |
| Used unit minted condition 58 / 2000 engine hours, distinct ID | Confirmed | source-verified | `tools/registry/machinery.ts:434-445`; `engine/machinery.ts:335`; `:82-90` | Effective |
| 2,200,000¢ basis reaches NAV via condition/fleet scaling (792,000¢ opening) | Confirmed | source-verified | `scenario.ts:42`, `:356-364`; `engine/scoring.ts:461-462` | Settled |
| `get_machinery_status` shows condition/hours but **not** payload | Gap (GT-009) | source-verified | `tools/registry/machinery.ts:184-305` | Observable |
| `buy_machine`/`lease_machine` accept `options` at handler but not in schema | Gap (GT-011) | source-verified | `tools/registry/machinery.ts:136-166`, `:344-351`; `tools/input-schema-fallbacks.json` `buy_machine` | Exposed |

## Full trace

**Public tool / action + exact schema.** `get_machinery_status` (`tools/registry/machinery.ts:184-305`, domain `machinery`, action `status`, `phase:'*'`, read-only, generated closed schema `get_machinery_status` keys). `buy_machine` (`:306-507`, action `buy`, `phase:'M/A/E'`; generated closed schema admits `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id` but **not** `options`/`optionIds` which the handler reads at `:136-166`). `lease_machine` (`:680-840`, action `lease`, same option-key gap). `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` (`tools/registry-types.ts:206`, `:276`) maps snake_case IDs at invoke only.

**Registration / availability predicate.** Entries in `machineryToolEntries` (`tools/registry/machinery.ts:180`), assembled into `TOOL_REGISTRY` (`tools/registry.ts:380-429`) with duplicate-name assertion (`:431-441`); `providerVisibleTools` (`:520-522`) hides only placeholders; `availableToolsForState` (`:498-517`) applies phase, generic `available`/`prerequisite` and `hire_contractor` gates — machinery acquisition has no hidden domain precondition.

**Handler → engine mutation.** `buy_machine` resolves the catalog row from `context.catalog.equipment.machines` (`:318-320`), rejects unknown equipment / used-unavailable / duplicate machine ID (`:321-363`), computes cost from catalog plus factory options (`:348-354`), enforces cash or loan limit (`:364-424`), stamps condition/hours/lead/resale (`:430-462`), posts `equipment` debit / `cash` credit once (`:463-480`), then calls `buyMachine(..., cashAlreadyPosted:true)` (`:481-483`; `engine/equipment-acquisition.ts:17-44`). `lease_machine` posts month 1 to `rent`/`cash` and schedules months 2–12 (`:741-779`), settled Nightly by `engine/finance/obligations-night.ts#machineryLeaseNight`.

**Scheduler / Night caller.** Availability is predicate-based: `machineDelivered(machine, yearIndex, day)` (`engine/machinery.ts:390-398`) gates binding in `engine/scheduler/machine-capability.ts:93-104`; a `MACHINE_DELIVERED` notice is posted at Night when the ordinal matches (`engine/machinery-system.ts:843-860`). No caller argument sets `availableDay`.

**Persisted state + invariants.** `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` validated at `engine/state/invariants-foundation.ts:302-305`; machine ID uniqueness at `engine/state/invariants.ts:795-796`; resale/purchase-cost bounds at `:896-903`; fuel-capacity coupling at `invariants-foundation.ts:315-321`. `assertStateInvariants` runs at every tick and persisted read.

**Observation / alert.** `get_machinery_status` reports `condition`, `engineHours`, `delivered`, `availableDay`, `fuelTankL`, `resaleValueCents`, `saleQuoteCents` (`:239-300`), but no `payloadTons`; buy/lease `data` reports `queuePosition`, `leadTimeDays`, `delivered` (`:487-503`).

**Ledger / NAV settlement.** `applyEffects` recomputes cash from the ledger; `engine/scoring.ts:461-462` sums `machine.resaleValueCents` into the machinery bucket (`:549`, `:571`). Used-unit full-condition basis is the used price, so resale cannot compound from the new price (`:438-445`).

**Exact source symbols.** `catalog/data/equipment.json:248-268,919-923`; `catalog/equipment.ts:8-29,87-125,164-221`; `tools/registry/machinery.ts:82-90,136-166,184-305,306-507,680-840`; `engine/machinery.ts:335,348-398`; `engine/equipment-acquisition.ts:17-44`; `engine/machinery-system.ts:843-860`; `engine/scenario.ts:42,346-372`; `engine/scoring.ts:461-462`; `tools/registry.ts:380-441,498-522`; `tools/registry-types.ts:206,276`.

**Evidence class.** All `source-verified` except catalog rows, `README.md` default-ruleset statement and the published reference-seed framing, which are `committed-artifact`. No runtime probe.

## Gate assessment

Exposed ~ (two schema gaps) · Reachable ✓ · Executed ✓ · Effective ✓ · Observable+recoverable ~ (no payload in status) · Settled+durable ✓ · Repeatable ✓ (IDs derived from issued sequence at `tools/registry/machinery.ts:82-90`).
