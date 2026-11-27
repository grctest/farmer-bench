# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The catalog entry and all three acquisition tools are exposed and post real cash/asset state once, but the advertised 600,000¢ starting-fleet resale anchor is not the engine's persisted basis and the leased unit is never returned.

## Persona trace (source-first, runtime not re-probed)

An agent inspects `get_machinery_status`, resolves `field_cultivator_15ft` once in the catalog, buys new/used (0-day lead) or leases, and expects the implement in the fleet immediately with cash debited once.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `buy_machine` (`src/farmbench/tools/registry/machinery.ts:309-507`), generated closed schema keys `equipmentId`/`equipment_id`, `used`, `financed`, `options`, `machineId` (`input-schema-fallbacks.json` `buy_machine`); `lease_machine` (`:683-840`) keys `equipmentId`, `machineId`, `options`; `get_machinery_status` (`:180-305`) phase `*` | source-verified | Exposed | Pass |
| Registration / availability predicate | `machineryToolEntries` (`machinery.ts:180`, orders 43/44/68); assembled once in `TOOL_REGISTRY` (`tools/registry.ts:113-193,380-429`); name uniqueness asserted (`:432-441`); `providerVisibleTools`/`exportToolSchemas` (`:520-522,586-645`); `availableToolsForState` (`:498-517`) — no state predicate on these tools | source-verified | Exposed / Reachable | Pass |
| Handler | `buy_machine.invoke` (`:315-505`) resolves catalog, computes cost/lead, posts `equipment`/`cash` via `applyEffects` (`:463-480`), calls `buyMachine(...,{cashAlreadyPosted:true})` (`:481-483`); `lease_machine.invoke` (`:689-838`) posts month 1 rent and schedules months 2-12 | source-verified | Executed | Pass |
| Engine mutation | `parseEquipmentCatalog` (`catalog/equipment.ts:164-197`) rejects duplicate machine IDs (`:170-177`) and duplicate/unknown starting-fleet IDs (`:179-192`); `buyMachine` (`equipment-acquisition.ts:17-44`) appends machine and records purchase basis; `leaseMachineCostCents` (`:71-76`) = monthly × 12 | source-verified | Effective | Pass |
| Scheduler / Night caller | `machineryLeaseNight` (`finance/obligations-night.ts:335-383`) settles due `lease_payment` items; **no lease-return sweep reads `leaseExpiryYearIndex`/`leaseExpiryDay`** (only writer is `machinery.ts:834-835`) | source-verified | Settled+durable | Fail (FC-04) |
| Persisted state + invariants | `MachineState` (`state/land-state.ts:28-70`); `buildStartingState` (`scenario.ts:346-374`) stamps starting cultivator `condition 60`, `engineHours null`, `resaleValueCents = 600000*60*0.6/100 = 216000`, `fullConditionValueCents = 600000*0.6 = 360000` (`STARTING_FLEET_VALUE_FACTOR=0.6`, `:42`); `fuelCapacityFor` null → no `fuelTankL` (`:348,365-371`); `assertStateInvariants` uniqueness/non-negative sweep (`state/invariants.ts:795-799,896-905`) | source-verified | Settled+durable | Fail (FC-03) |
| Observation / alert | `get_machinery_status` publishes `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `delivered`, `availableDay` (`machinery.ts:239-300`); `MACHINE_DELIVERED` notice (`machinery-system.ts:843-860`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | `applyEffects` post `equipment`/`cash` once (`machinery.ts:463-483`); `scoreFarmRun` sums `machine.resaleValueCents` into NAV (`scoring.ts:461-464`) | source-verified | Settled | Pass |
| Exact catalog truth | `equipment.json:329-354`: `kind tillage`, `tier T1`, `mount tractor`, `required_power_hp 150`, `working_width_m 4.6`, `purchase 1,200,000`, `used 630,000`, `lease 27,000`, `capabilities ["till"]`, `lead_time_days 0`, `fuel_capacity_l null`; starting fleet `equipment.json:937-941`: condition 60, engine_hours null, resale 600,000 | source-verified | Exposed / Effective | Pass |

## Full trace

1. **Public tool/action + schema**: `buy_machine`, `lease_machine`, `sell_machine`, `get_machinery_status`. `TOOL_REGISTRY` builds one closed schema per tool; the broad dispatcher validation schema (`validationSchemaFor`, `registry.ts:221-255`) admits the handler keys, while the provider-facing fallback keys come from `input-schema-fallbacks.json`.
2. **Registration/availability**: `machineryToolEntries` are spread once at `registry.ts:169`; there is no placeholder or shadow registration for `buy_machine`, `lease_machine` or `get_machinery_status`.
3. **Handler → engine mutation**: used purchase mints `condition 58`, `engineHours 2000`, `fullConditionValueCents = 630000`, `resaleValueCents = 630000*58/100 = 365400` (`machinery.ts:430-462`); cash debit is posted once and `buyMachine` is called with `cashAlreadyPosted: true` so it only appends the asset and records basis. New purchase at 1,200,000¢ uses condition 100/hours 0. Lease posts 27,000¢ rent now and schedules 11 more at 30-day intervals (`:741-779`), mints condition 100 / hours 0 / resale 0.
4. **Scheduler/Night**: 0-day lead means `availableYearIndex/Day` are not stamped, so `machineDelivered` returns true (`machinery.ts:389-398`) and the unit is bindable immediately. `machineryLeaseNight` debits scheduled rent; **the 12-month expiry never removes the leased machine** (FC-04).
5. **Persisted state/invariants**: machine ids are unique (`assertUnique`, `invariants.ts:795-799`); money is integer cents (`core/money.ts`), and ledger cash must equal `finance.cashCents` (`invariants.ts:698-700`).
6. **Observation/alert**: all acquisition truth is visible through `get_machinery_status`.
7. **Ledger/NAV**: purchase debits `equipment` and credits `cash`; NAV includes the machine at `resaleValueCents`. The *catalog* 600,000¢ anchor is reduced to 216,000¢ persisted resale by the 0.6 opening factor and the condition multiplication (FC-03).
8. **Evidence class**: every claim above is `source-verified`. Committed baselines in `docs/reference/scripted-year-baseline.json` are `committed-artifact` only; no runtime probe was run.

## Gate assessment

- **Exposed** Pass — exactly one entry per tool; correct machinery domain and M/A/E (status `*`) phase.
- **Reachable** Pass — no hidden state, cash checks return `INSUFFICIENT_CASH` non-destructively.
- **Executed** Pass — handlers mutate fleet/ledger synchronously.
- **Effective** Pass (with caveat FC-03) — cash and assets change.
- **Observable/recoverable** Pass — status discloses delivered/resale/condition.
- **Settled/durable** Fail — lease return missing (FC-04); anchor basis drifted (FC-03).
- **Repeatable/economical** Source-pass for duplicate-id guard; runtime not re-probed.
