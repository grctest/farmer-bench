# Stage 01 — Identity, catalog and acquisition

## Stage question

Is `utility_tractor_75` loaded once as a valid T1 / 75 hp tractor with `transport_machine`, and are the new, used and lease prices plus the 0-day lead enforced by the acquisition handler with the used unit minted at condition 58 / 2000 hours?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Catalog row + `get_machinery_status` + `buy_machine`/`lease_machine` registry entries |
| Reachable | Pass | source-verified | T1 needs no operator certification; `buy_machine`/`lease_machine` are M/A/E tools; machinery domain is active because the starting fleet exists |
| Executed | Pass | source-verified | Handler validates the catalog row, prices from the catalog, stamps lead/used state, posts one ledger line |
| Effective | Pass | source-verified | Machine enters `state.machinery.machines`, cash and equipment ledger move, NAV includes `resaleValueCents` |
| Observable & recoverable | Pass | source-verified | `get_machinery_status` returns condition, hours, delivered, availableDay, resale, book and sale quote; `cancel_machine_order`, `sell_machine` exist |
| Settled & durable | Pass | source-verified | Ledger post + persisted machine; invariants check machine resale/purchase basis |
| Repeatable & economical | Partial | source-verified | A second unit can be bought (starting-fleet duplicate rule), but economic viability is not established without a run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog id/name/tier/power/capability | `src/farmbench/catalog/data/equipment.json:5-28` | source-verified | Confirmed: `utility_tractor_75`, "Utility tractor (75 hp)", T1, 75 hp, `["transport_machine"]` |
| New / used / lease price | `equipment.json:20-22` | source-verified | 2,800,000 / 1,470,000 / 63,000 cents |
| 0-day lead | `equipment.json:26` (`lead_time_days: 0`) | source-verified | Confirmed |
| 70 L tank, 7 L/h, 30 kph | `equipment.json:12,16,27` | source-verified | Confirmed |
| Loader validates once and rejects duplicates | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (`:191-224`) | source-verified | Duplicate ids throw |
| `transport_machine` is a catalog operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (`:8-30`, entry `:27`) | source-verified | Confirmed |
| `validateMachine` admits the row | `src/farmbench/catalog/equipment.ts#validateMachine` (`:227-259`) | source-verified | Tractor has non-null `power_hp`; no header/mount violations |
| T1 needs no certification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`) | source-verified | Returns true for anything not T2/T3 |
| Buy handler prices from catalog | `src/farmbench/tools/registry/machinery.ts#buy_machine` (`:879-882`) | source-verified | `costCents = purchase_price_cents + options`; used adds used price and `leadTimeDays = 0` |
| Used mint condition / hours | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (`:639`); `machinery.ts:1154-1156` | source-verified | condition 58, 2000 engine hours, `lastServiceEngineHours` 2000 |
| Caller machineId is not authoritative | `machinery.ts:891-904` | source-verified | Issued id from `nextMachineId`; caller id echoed as ignored |
| Lead horizon guard | `machinery.ts:959-974` | source-verified | For the 75 hp tractor lead is 0, so the guard never binds |
| Lease recurrence | `machinery.ts:1653-1918`; `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Month 1 posted now; months 2-12 scheduled as `lease_payment` and settled at Night |
| Single cash/NAV post | `machinery.ts:1235-1255`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (`:53-80`) | source-verified | `applyEffects` posts cash; `buyMachine` gets `cashAlreadyPosted: true` and does not debit again |
| Starting-fleet duplicate allowed | `src/farmbench/tools/registry/machinery.ts:602-614` | source-verified | Because the id is in `starting_fleet`, a second unit is not refused as `DUPLICATE_EQUIPMENT` |

## Full trace

- Public tool: `buy_machine` / `lease_machine` (`src/farmbench/tools/registry/machinery.ts:820`, `:1653`).
- Schema / registration / availability: `domain: 'machinery'`, `phase: 'M/A/E'`; `availableToolsForState` (`src/farmbench/tools/registry.ts:747-771`) filters only by phase, `available` predicate, prerequisite domain and external-labour rule. No machinery acquisition predicate hides the tool.
- Handler: `buy_machine` resolves the catalog row, checks tier, parses factory options, computes `costCents`, lead time, late-window/lifting refusals, idempotent order replay, horizon guard, owner-hours cap, optional dealer financing and cash, then stamps the `MachineState`.
- Engine mutation: `applyEffects` posts `equipment` debit / `cash` credit; `buyMachine` appends the machine and records purchase basis for tax.
- Scheduler / Night: no Night caller for acquisition; lease payments are settled by `finance/obligations-night.ts`.
- Observation: `get_machinery_status` (`machinery.ts:632-815`) exposes `delivered`, `availableDay`, `condition`, `engineHours`, `hoursUntilService`, `resaleValueCents`, `bookValueCents`, `saleQuoteCents`, lease expiry.
- Ledger / NAV: equipment/cash posting once; `scoreFarmRun` adds `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:574-577`).
- Invariants: `assertStateInvariants` validates machinery resale and purchase-cost fields (`src/farmbench/engine/state/invariants.ts:1449-1456`).

## Source-verified specifics and gaps

- The 0-day lead means a new utility tractor is delivered in the same tick; `machineDelivered` still gates binding generically (`src/farmbench/engine/scheduler/machine-capability.ts:234-245`).
- A used unit is minted at exactly `USED_MACHINE_CONDITION` 58 and 2000 hours; a caller cannot supply those values.
- Gap carried to stage 10: for a new unit `resaleValueCents` is stamped at `costCents` (`machinery.ts:1181`), while the sale quote applies the 25% haircut (`machinery.ts:565-580`).
