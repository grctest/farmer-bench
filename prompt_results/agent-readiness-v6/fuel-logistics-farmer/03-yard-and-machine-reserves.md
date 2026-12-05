# 82 / Stage 3 — Yard and machine reserves

Constants: `YARD_TANK_CAPACITY_L = 2000` (`engine/machinery.ts:1292`),
`FUEL_TANK_RESERVE_L = 5` (`:1298`). `refuelTank` (`:598-615`, symbol-verified;
used at `tools/registry/machinery-logistics.ts:893,980`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Yard capacity incl. incoming | `orderYardFuel` rejects `onHand+incoming+litres > 2000+1e-9` → `TANK_CAPACITY` (`machinery-logistics.ts:1263-1281`); machine branch checks `yardAfter+pending+shortfall` (`:939-953`) | source-verified | Pass |
| Machine capacity | `capacity = fuelCapacityL ?? catalogCapacity ?? defaultFuelCapacityL()` (`:838-839`); `space<=0 && !winterSwap` → `TANK_FULL` (`:846-853`); fill clamped to space (`:854-856`) | source-verified | Pass |
| Machine reserve floor | `fuelBurnAgainstReserve` (`engine/machinery.ts:1399-1419`): usable = `max(0, before-5)`, tank never below floor, `dry` flags shortfall | source-verified | Pass |
| Yard reserve floor | **None.** `consumeDiesel` (`machinery-logistics.ts:1314-1348`) may draw yard stock to 0; no floor constant or check exists for the yard tank | source-verified (absence) | Partial — by design gap |

## Notes

- Winter-swap exception: `grade='winter'` with full tank replaces the load
  instead of `TANK_FULL` (`:842-856`). On the yard branch a winter swap still
  draws `fromYard` litres from inventory and posts book value while tank
  litres are unchanged (`:978-1013`) — replacement semantics, acceptable,
  but the swapped-out summer litres vanish without a disposal leg (Low,
  disclosed here only).
- Integer litres enforced at the handler (`:768`) and in
  `fuelDeliveryCostCents` (safe-integer throw, `engine/fuel-pricing.ts:46-48`).
  Shock revalidation can later make a scheduled quantity fractional — Stage 6.
- The persona's "never breach reserve" is enforceable for machines (5L floor
  in burn) but is **agent policy only for the yard** — no tool exposes a
  yard-floor setting. Recorded as Low F6b in findings, not a blocker.

## Stage verdict: Partial

Capacities and the machine reserve are enforced with specific, non-destructive
rejections; no yard reserve floor exists to enforce.
