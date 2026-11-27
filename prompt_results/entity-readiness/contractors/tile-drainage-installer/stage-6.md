# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Benefit gated on a real qualified completion, not a paid booking | `machinery.ts:2865-2877`; `coop-system.ts:783-786` | source-verified | Present |
| Trafficability / water state changes through work order | `coop-system.ts:643-680`; `tile-drainage.ts:153-161`; `agronomy-field-weather.ts:125-154` | source-verified | Present |
| Storm blowouts and outlet maintenance are real follow-up states | `agronomy-field-weather.ts:150-154` (`applyTileBlowout`); `water-operations.ts:540-625` (`setControlledDrainage`, `setOutletBlocked`) | source-verified | Present |
| Caller cannot declare drained via a label at booking | effect derived from field/catalog state | source-verified | Present |

## Trace
`contractorTileInstallEffect` writes `tileInstalled:true` and the tile system only when the field exists, is not already tiled and soil temperature > 0 (`coop-system.ts:653-668`). The drainage coefficient then feeds field-water flux (`agronomy-field-weather.ts:127-144`) and `drainageNightEffects` (`automation.ts:209-225`). A seeded blowout applies `applyTileBlowout` (`agronomy-field-weather.ts:150-154`), and outlets can be controlled/blocked through `water-operations.ts:540-625`. These are real state transitions, not cosmetic notices. Missing guard: `FIELD_NOT_TRAFFICABLE` is checked only for `service==='till'` (`machinery.ts:2122-2136`), so a tiling installer can be booked onto a saturated field as long as it is not frozen (TD-03).

## Verdict
**Partially functional** — drainage and follow-up states are real; one trafficability precondition is missing.
