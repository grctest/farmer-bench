# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional** — the catalog identity, prices, 7-day
lead, used condition and lease term all re-derive correctly; the optional
`recommendationId` argument on `buy_machine` is still rejected by the closed
schema (finding **SUB-04**).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` `machines[id=subsoiler]` | id `subsoiler`, name "Subsoiler", kind `tillage`, tier `T1`, mount `tractor`, `required_power_hp` 150, `working_width_m` 3, `working_speed_kph` 5, `capabilities: ["till"]`, `lead_time_days` 7, `acres_per_hour: null`, `fuel_l_per_hour: null`, `fuel_capacity_l: null` | source-verified |
| Prices | same row | `purchase_price_cents` 900,000; `used_price_cents` 472,500 (52.5 %); `lease_cents_per_month` 20,250 | source-verified |
| Operation enum | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | includes `till` | source-verified |
| Loader | `catalog/equipment.ts#parseEquipmentCatalog` | asserts duplicate ids, tractor-mounted implements must publish `required_power_hp`, and `assertNoOrphanImplements` requires a tractor with `power_hp >= 150` (the opening `row_crop_tractor_150` has 150) | source-verified |
| Tier gate | `equipment-acquisition.ts#machineTierAllowedFor` | T1 needs no certification; only T2/T3 are gated | source-verified |
| Buy | `tools/registry/machinery.ts#buy_machine` → `equipment-acquisition.ts#buyMachine` | used = condition 58 (`USED_MACHINE_CONDITION`), engineHours 2,000 (`USED_MACHINE_ENGINE_HOURS`); new lead 7 days → `availableYearIndex/Day`; `LEAD_TIME_EXCEEDS_HORIZON` if it cannot clear day 365; `equipment`/`cash` journal posted once; duplicate guard `duplicateEquipmentAcquisition`; `equipmentOrderMarker` makes a same-day repeat return `idempotentReplay`; owner 0.25 h charged | source-verified |
| Lead-time usage | `engine/machinery.ts#machineDelivered` | blocks binding until the delivery ordinal | source-verified |
| Lease | `tools/registry/machinery.ts#lease_machine` + `equipment-acquisition.ts#leaseMachineCostCents` | first month (20,250¢) debited now, 11 payments scheduled at 30-day steps; term 12 mo; `leaseExpiryYearIndex/Day`; leased units carry `resaleValueCents: 0` and cannot be sold/auctioned (`LEASED_MACHINE`) | source-verified |
| Lease return | `engine/machinery-system.ts#repossessExpiredLeases` | Night pass removes the unit at the expiry ordinal (no cash) | source-verified |
| Recommendation arg | `buy_machine` closed schema vs `equipmentDealerQuote`; `validateToolArgs` | `recommendationId` rejected as an additional property (SUB-04) | runtime-probed (validation boundary) |

## End-to-end trace

1. **Exposed** — `buy_machine` and `lease_machine` are `M/A/E` tools in
   `machineryToolEntries`; `TOOL_BY_NAME` asserts unique tool names so there is
   no shadow `subsoiler`/`till` registration.
2. **Reachable** — the opening fleet already owns a 150 hp tractor, so the
   agent only needs the subsoiler; cash, tier (T1) and duplicate checks are the
   only gates. A 7-day new order placed after day 358 is refused with
   `LEAD_TIME_EXCEEDS_HORIZON` and an enabling tool.
3. **Executed** — `buyMachine` appends the machine and (via the ledger) debits
   `cash` once; a second identical call on the same day replays the marker
   instead of minting a second unit.
4. **Effective** — the new unit starts at condition 100 / 0 h and
   `fullConditionValueCents = costCents`; the used unit starts at 58 / 2,000 h
   with a realistic, haircutted resale value; the 7-day lead is enforced by
   `machineDelivered` in activation and capability gates.
5. **Observable** — `buy_machine` returns `leadTimeDays`, `queuePosition`,
   `delivered`, `used`; `get_machinery_status` exposes condition, hours,
   service clocks, laid-up and lease state.
6. **Settled** — purchase posts `equipment` debit / `cash` credit; lease posts
   `rent` debit / `cash` credit; `scoreFarmRun` sums `machine.resaleValueCents`
   (zero for leased) into NAV.
7. **Repeatable** — the duplicate guard blocks a second subsoiler while one is
   owned; the lease return removes the unit at expiry so a second lease cycle
   works.

## Notes

- The used machine at 472,500¢ arrives at condition 58 with 2,000 engine
  hours; `fullConditionValueCents` is stamped to the new price, so the resale
  basis is the "used" expectation rather than full retail.
- **SUB-04**: `fallbackArgKeysFor('buy_machine')` includes
  `recommendationId` (via `DEALER_HANDLER_ARG_KEYS`), but the closed generated
  schema that `validateToolArgs` enforces does not; the documented
  `recommendationId` purchase path is unreachable from the provider.
