# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified), with one economic note (UT-01).

## Claim under test

`utility_tractor_75` loads once as "Utility tractor (75 hp)", a T1 tractor at 75 hp with
`transport_machine`; `validateMachine` admits it; `get_machinery_status` exposes condition and
hours; `buy_machine` prices new 2,800,000c, used 1,470,000c and lease 63,000c with a 0-day lead;
a used unit mints at condition 58 / 2,000 h; the lease recurs; cash, inventory and NAV post once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Catalog row loads once | `src/farmbench/catalog/data/equipment.json` machines entry; duplicate ids rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) | source-verified |
| Name/kind/tier/power | catalog row: `Utility tractor (75 hp)`, `tractor`, `T1`, `power_hp: 75`, `mount: self_propelled` | source-verified |
| `transport_machine` capability | catalog `capabilities: ["transport_machine"]`; operation is in `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits it | `#validateMachine` (227-260): power positive, no header/tractor-mount rules violated | source-verified |
| Status exposes condition/hours | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-720): `condition`, `engineHours`, `hoursUntilService`, `odometerKm`, fuel fields | source-verified |
| New price 2,800,000 / used 1,470,000 / lease 63,000 | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 via `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` (107-112) | source-verified |
| 0-day lead | catalog `lead_time_days: 0`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (705-723) returns it; used forces 0 (buy 910) | source-verified |
| Used mints at 58 / 2000 h | `buy_machine` 1180-1210: `condition: used ? USED_MACHINE_CONDITION : 100`, `engineHours: used ? 2000 : 0`; `USED_MACHINE_CONDITION` = 58 (`machinery.ts` 692) | source-verified |
| Caller cannot set condition/id | `buy_machine` 914-920 discloses a caller `machineId` as ignored; condition/hours are literals | source-verified |
| Lease recurs at Night | `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (464); caller `finance-system.ts` 190; expiry repossessed at `machinery-system.ts` 687 / 1641 | source-verified |
| Cash posts once | `buyMachine` (`equipment-acquisition.ts` 53-80) with `cashAlreadyPosted` from the tool; `recordPurchaseBasis` stores the basis | source-verified |
| NAV includes machines | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weight 0.75/1 at 1086/1118 | source-verified |

## Trace

- Tools: `buy_machine` (`machinery.ts` 848), `lease_machine` (1689), `get_machinery_status` (655).
- Availability: `machinery` domain tools, phase `M/A/E`; `availableToolsForState` applies phase and
  any `prerequisite`/`available` predicate (none here).
- Handler -> engine mutation: `buy_machine` -> `src/farmbench/engine/equipment-acquisition.ts#buyMachine`
  -> `state.machinery.machines` + `recordPurchaseBasis`; lease -> persisted `leased`, expiry stamps
  consumed by `machineryLeaseNight` and `repossessExpiredLeases`.
- Persisted state/invariants: machine records in `FarmState.machinery`; machinery invariants in
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Observation: `get_machinery_status` (condition, hours, lease expiry, cold/fuel regime).
- Ledger/NAV: cash debit via the tool's posting; NAV via `machinery` bucket in `scoring.ts`.

## Finding UT-01 (Medium)

A used unit is bought for 1,470,000c but the engine immediately values it far lower. At condition
58 / 2000 h the resale basis is `2,800,000 x 0.58 = 1,624,000`; `appraisalResaleCents`
(`src/farmbench/engine/transaction-friction.ts` 127-142) subtracts wear `min(.6, 2000/5000)=0.4`
and age `min(.4, 2 x .05)=0.1`, then the 25% haircut: `1,624,000 x 0.5 x 0.75 = 609,000c`.
So one used purchase posts a ~861,000c NAV loss (61% of the price) on day 0. This is
source-derived arithmetic, not a runtime observation. It is consistent with the documented
loss-making resale basis but not with the used asking price; either the used price or the mint
condition/hours basis should be reconciled. Fix: price used units from the same
hours/haircut basis (`realisticResaleValueCents`) plus the dealer margin, or mint used units at a
condition consistent with their asking price. Owner: `src/farmbench/engine/machinery.ts#realisticResaleValueCents`
and `src/farmbench/tools/registry/machinery.ts#buy_machine`.

Positive regression: a used unit's day-0 NAV is within a documented dealer margin of its price.
Negative regression: a leased unit still has NAV 0 (`realisticResaleValueCents` 618-634) and
cannot be sold or auctioned (`machinery-auction.ts` 49-53).
