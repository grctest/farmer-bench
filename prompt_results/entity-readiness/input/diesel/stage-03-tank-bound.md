# Stage 3 — Tank bound (`diesel`)

The public handler fails closed with `TANK_FULL` when there is no room, clamps fill to available space and rejects yard overfill with `TANK_CAPACITY`; `refuelTank` itself silently clamps to capacity and does not enforce the 5 L reserve, which lives on the burn path.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Handler capacity guard | `space = capacity - tankBefore`; `TANK_FULL` when `space <= 0` (machinery-logistics.ts:567-582) | source-verified | present |
| Fill clamp | `fill = min(litres, space)`, winter-swap exception (:583-585) | source-verified | present |
| Yard capacity | `TANK_CAPACITY` / `YARD_TANK_CAPACITY_L` check (:668-681,992-1010) | source-verified | present |
| Helper clamp | `refuelTank` (machinery.ts:495-501) returns `min(capacity, current+amount)` silently | source-verified | gap (F-02) |
| 5 L reserve | `FUEL_TANK_RESERVE_L = 5` (:1121), enforced in `fuelBurnAgainstReserve` (:1221), not in `refuelTank` | source-verified | scope drift (F-02) |

## Complete trace

- **Public tool/action:** `refuel` with `machineId`, `litres`, `source: yard|pump`, `grade: summer|winter`.
- **Registration/availability:** single registry entry; power-unit requirement for implements (:550-566).
- **Handler:** validates source/grade, derives capacity, rejects full tank, clamps fill, checks cash, posts expense.
- **Engine mutation:** `fuelTankL = refuelTank(0, tankBefore+fill, capacity)` (:622-627,709-714).
- **Scheduler/Night caller:** yard delivery creates a lot; no litres minted (unique lot id + dedupe).
- **Persisted state/invariants:** tank level survives ticks; `assertStateInvariants` at commit.
- **Observation/alert:** `fuelReserveL`, `usableL`, `FUEL_RESERVE_LOW` notice (machinery.ts:1186, machinery-system.ts:1455+).
- **Ledger/NAV:** one posting per accepted fill.

## Related findings

F-02 (helper-level clamp/scope drift).

## Resolved / now-fixed

Overfill fails closed at the handler; no litre minting or double credit confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `fuel-pricing.ts`, `machinery-system.ts`, `machinery.ts`, `scoring.ts`, `supply-shocks.ts`, `machinery-logistics.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
