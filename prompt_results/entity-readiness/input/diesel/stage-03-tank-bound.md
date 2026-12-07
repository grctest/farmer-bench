# Stage 3: Tank bound

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Machine tank | `space = capacity − tankBefore`; `TANK_FULL` when none | `tools/registry/machinery-logistics.ts:844-859` | source-verified |
| Fill bounded | `fill = min(litres, space)` (winter swap bounded by capacity) | `machinery-logistics.ts:860-862` | source-verified |
| Yard tank | `onHand + incoming + litres ≤ 2000` else `TANK_CAPACITY` | `machinery-logistics.ts:1267-1286` | source-verified |
| Refuel clamp | `refuelTank` clamps to capacity | `engine/machinery.ts:615-628` | source-verified |
| Overflow result | `withResult:true` returns `TANK_OVERFILL` + overflow litres | `machinery.ts:582-627` | source-verified |
| Reserve | `FUEL_TANK_RESERVE_L = 5` | `machinery.ts:1297-1298` | source-verified |

An overfill is prevented before charging: `fill` is the smaller of the request and free space, and the yard order checks the cap including incoming deliveries. No litres are minted.

Caveat: the refuel tool calls `refuelTank` without `withResult` (`machinery-logistics.ts:899-904,986-991`), so the overflow branch is not used; the clamp is silent. Because `fill` is already bounded, this does not lose or create litres today, but a future caller passing an unbounded amount would be silently truncated rather than told `TANK_OVERFILL`.

**Stage 3 verdict: Fully functional** (with latent clamp caveat DIE-02).
