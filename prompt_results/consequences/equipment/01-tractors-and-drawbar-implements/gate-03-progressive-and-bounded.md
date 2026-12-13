# Gate 3 — Progressive and bounded

Wear, breakdown hazard, soil damage and debt must grow with hours/exposure
under explicit clamps, with no instant arbitrary reset or unbounded integer.

**Gate verdict: PASS for growth and clamps; FAIL on the bounded-reset rule for
routine maintenance.**

## Progressive growth (source-verified)

| Quantity | Formula | Clamp | Symbol |
|---|---|---|---|
| Condition wear per tick | `min(5, hours × wearFactor × 0.1 × weatherMult × (1+overload))` | 5 points/tick | [[src/farmbench/engine/machinery.ts#applyMachineWear]] |
| Wear factor | `(freezing ? 4 : 0.5) × (1 + fuelQualityUplift)` | weather ×2.5 mud / ×1.6 frozen / ×1.5 forced | same |
| Breakdown hazard | `min(0.25, 0.01 + 0.15 × (100−condition)/100 × min(1, hours/10))` | 0.25 standalone | [[src/farmbench/engine/machinery.ts#breakdownHazard]] |
| Combined hazard | base + neglect uplift + cold risk | 0.6 combined | [[src/farmbench/engine/machinery.ts#machineBreakdownProbability]] |
| Neglect uplift | `neglectUpliftPct(min(40, ⌊overdueHours/10⌋)) + (overdue ? 0.02 : 0)` | 40 debt points | [[src/farmbench/engine/machinery.ts#machineryNeglectUpliftWithLedger]] |
| Till structural break | `(hours/8) × (0.005 + wear×0.05) × (deep ? 1.5 : 1)` | 0.12 | [[src/farmbench/engine/machinery-system.ts#tillageImplementBreakageHazard]] |
| Deep compaction | `clamp((deep ?? compaction) × (1−0.55×deepRelief) + uplift×0.15, 0, 1)` | 0..1 | [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]] |
| Rooting depth | `min(200, max(prior, 60 + deepRelief×60))` | 200 cm | same |
| Deferred upkeep debt | `100 c/point/week`, capped 53 weeks/year | annual cap | [[src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual]] |
| Auction gross | book × condition/100 × `1/(1+h/4000)` × age factor × (1±10%) | age floor 0.4 | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |

## Bounded-reset check

- **FAIL (finding F1):** `runScheduledMaintenance` calls
  `repairMachine(machine, 100 - machine.condition, 0)` and sets
  `outOfService: false`. Condition 1 → 100 in one Night for
  `2% of value + 12_000c`, bypassing `repairQuoteCents`, parts delay and
  `readyTick`. It fires automatically when either the 100-hour or 500-km clock
  is crossed, or on demand via `schedule_maintenance`. Source:
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- Repair itself is bounded: gain is caller-bounded 1..100 and capped at
  100−condition; cost scales with the applied gain
  ([[src/farmbench/engine/machinery.ts#machineRepairQuote]]).
- Fire loss is a fixed severity band (15/25/35 points), capped 0..100.
- No unbounded integer was found: all cash legs are rounded safe integers and
  condition clamps at 0/100.

## Evidence

Source-verified formulas above. Runtime outcomes at seeds 1/2/3 and 365/730
days: **not re-probed**.
