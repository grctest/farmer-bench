# Stage 9 — Interaction with the dairy enterprise it serves

**Status: pass for the milk→tank→sale loop (with the F-TANK-02 clamp caveat).**
Evidence class: `source-verified`.

## End-to-end milk loop

1. **Production** — `dailyMilkKg` (`src/farmbench/engine/dairy-operations.ts`)
   and the Wood curve are consumed by `productUnitsPerHead`
   (`src/farmbench/engine/livestock-tick-helpers.ts:507`) inside
   `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1594`).
   The result is scaled by `(1 - tankDumpShareValue)` and added to
   `herd.productUnits` at Night; non-dairy herds take a different branch.
2. **Cooling** — `createLivestockSystem` (`src/farmbench/engine/livestock.ts:394`)
   supplies `coolerFailure` and live weather; `advanceHerdForTick` calls
   `dairyTankTick` on every phase tick and persists `herd.tankTempC`
   (`livestock-tick.ts:1822`).
3. **Buffer** — `herd.productUnits` is the 2,000 L buffer (clamped in
   `finalizeHerdTick`, see F-TANK-02) and is also counted by
   `bulkTankOccupancyLitres`.
4. **Collect** — `manage_livestock action=collect productId=milk`
   (`registry-livestock.ts:1440-1975`) draws the herd bucket into a `milk`
   inventory lot. It refuses a bound, unserviceable tank (`COOLER_UNAVAILABLE`),
   a milk hold (`MILK_HOLD`), a positive antibiotic screen, a withdrawal
   (`WITHDRAWAL_BLOCKED`) and a full tank (`TANK_FULL`).
5. **Sale** — `sell_product` with `productId: 'milk'`
   (`registry-livestock-sales.ts:1029`) runs `bulkTankObservation` over dairy
   herds, `milkOutletBlock` over persisted temperature/SCC/lot state, applies
   the graded dump share and `milkSpoilageShare` to revenue, posts the cash and
   revenue ledger, and returns `milkGrade`, `tankDumpShare`, `milkSpoilageShare`.
   The processor outlet also returns a pickup record.

## Cooler-failure event

- `isEventActive(state.events, 'cooler_failure', ticks)` (`events.ts:457`) and
  `!powerAvailable(state)` (`power-system.ts:268`) both feed `coolerFailure`.
- With failure active, `nextTankTempC` raises temperature by +3 °C/tick and
  disables removal, so a tank at 3 °C goes 6 → 9 °C in two Night ticks.
- At 9 °C, Night sets `productUnits = 0` (`livestock-tick.ts:1831`) and posts a
  `losses`/`livestock_sales` entry for `dumpedMilkLossCents`
  (`dairy-operations.ts:1296`). The dump notice is `COOLER_FAILURE` (or
  `WARM_TANK` when warm without the event).
- A full tank refuses further collection (`TANK_FULL`), but see F-TANK-02: the
  check is on current occupancy, and production is clipped silently at Night.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock collect`, `sell_product`, `manage_dairy`. |
| Reachable | Pass | Milk appears only after `dailyMilkKg` + a bound serviceable tank. |
| Executed | Pass | Tick, collect, sale, dump all run from live systems. |
| Effective | Pass | Dumped volume removed, loss recorded, sale revenue scaled by dump/spoilage. |
| Observable | Pass | `tankTempC`, `dumpShare`, `milkGrade`, `milkSpoilageShare` published. |
| Recoverable | Partial | `cool_tank` and `service_cooler` recover temperature; capacity cannot be refused upward (F-TANK-02). |
| Settled | Pass | Sale/settle ledger paths use integer cents and once keys. |

## Finding

- **F-TANK-02 (Medium):** a full tank blocks *collect* (`TANK_FULL`) but not
  *production*; the overflow is silently truncated in `finalizeHerdTick`
  instead of queueing/rejecting, which is the prompt's core-loop criterion for
  "block deliveries when full".
