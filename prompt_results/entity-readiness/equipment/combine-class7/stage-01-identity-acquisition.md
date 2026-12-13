# Stage 1 - Identity, catalog and acquisition

Verdict: **Partially functional** (C7-01, C7-05).

## Claim under test

`combine_class7` loads once as "Combine (used class 7)", a T1 combine; operations list `harvest`,
`unload_grain`, `transport_machine`; `validateMachine` admits it; status shows condition 60 / 4100 h
/ 350 bu for the starting instance; `buy_machine` prices 9,500,000c new, 4,987,500c used and
213,750c lease with a 14-day lead; used mints at 58 / 2000 h (distinct from the starting unit); the
5,500,000c starting resale is consumed by NAV rather than hard-coded in a notice.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Loads once | `src/farmbench/catalog/data/equipment.json`; duplicates rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) | source-verified |
| T1 combine | catalog row (`tier: T1`, `kind: combine`, `grain_tank_bu: 350`, `acres_per_hour: 4`) | source-verified |
| Capabilities | catalog `capabilities: ["harvest","unload_grain","transport_machine"]`; `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits | `#validateMachine` (227-260) | source-verified |
| Status condition/hours/tank | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-760) | source-verified |
| Prices/lease | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 | source-verified |
| 14-day lead delays availability | catalog `lead_time_days: 14`; `#equipmentLeadTimeDays` (705-723); `buy_machine` 1150-1180; `#machineDelivered` (747-756) | source-verified |
| Used mints at 58 / 2000 h | `buy_machine` 1180-1210; `#USED_MACHINE_CONDITION` (692) | source-verified |
| Starting instance 60 / 4100 h / 5.5M | `src/farmbench/catalog/data/equipment.json` starting_fleet; loaded by `src/farmbench/engine/scenario.ts` 590-628 | source-verified |
| Starting resale consumed by NAV | `src/farmbench/engine/scoring.ts` 814-816 (`machine.resaleValueCents`) | source-verified |

## Findings

### C7-01 (Medium) - used NAV basis
Paid 4,987,500c; day-0 basis `9,500,000 x 0.58 x (1 - 0.4 - 0.1) x 0.75 = 2,066,250c`
(`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142), a ~2,921,250c
immediate NAV loss. Fix: price used from the same basis plus margin, or mint a consistent
condition. Positive regression: day-0 NAV within the documented dealer margin. Negative
regression: leased kit keeps NAV 0.

### C7-05 (High) - the starting combine's stamped resale (5,500,000c) is inconsistent with the engine's appraisal, so the first wear cliff drops NAV by ~4.7M
The opening machine is stamped `resaleValueCents: 5,500,000` and `fullConditionValueCents:
9,166,667` (`scenario.ts` 590-628). Any later condition write calls
`src/farmbench/engine/machinery.ts#withRecomputedResale` (594-616), which reprices through
`#realisticResaleValueCents` (618-634): at condition ~60 / 4100 h the wear 0.6 and age 0.2 factors
leave 20% of 5,500,000, times the 0.75 haircut = ~825,000c. So the first wear tick writes NAV down
by ~4.68M with no cash event. This affects only the opening instance (bought units are stamped
consistently), but it can swing solvency/credit and is a hidden basis change.

Fix: stamp opening fleet machines through `realisticResaleValueCents` (or stamp a
`fullConditionValueCents` consistent with the appraisal), and add an invariant that
`resaleValueCents` equals the appraisal of `(condition, engineHours, age)`.

Positive regression: after one wear tick, NAV changes only by the wear delta. Negative
regression: a bought new machine still starts at cost and a leased one at 0.

## Notes

The starting instance is condition 60 / 4100 h, distinct from a used-market mint (58 / 2000 h).
