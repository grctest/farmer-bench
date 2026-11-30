# Stage 2 — Placement

**Verdict:** Fully functional. `rentedHivesForField` credits only colonies bound to the requested field through persisted apiary seams, weighted by health and placement factor; a caller-supplied hive count cannot inflate the effect.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Field-bound rented colonies | `src/farmbench/engine/bees.ts#rentedHivesForField:694` | source-verified | pass |
| Placement-factor weighting | `bees.ts:715-717` (`healthPct/100 * placementFactor`) | source-verified | pass |
| Farm-wide vs field pool | `bees.ts#effectiveHives:672` | source-verified | pass |
| Harvest consumes field credit | `src/farmbench/engine/crop-completion-harvest.ts:1004-1013` | source-verified | pass |
| Observation caller | `src/farmbench/engine/observe-alerts.ts:1991`; `tools/registry/observability.ts:677` | source-verified | pass |

## Complete trace

- **Exposed:** placement/seam tools registered once; no shadow field-credit path.
- **Reachable:** requires an accepted contract, a live colony and a persisted seam mapping colony→field.
- **Executed:** `rentedHivesForField` reads only `state.apiaryContracts`, `state.apiarySeams`, `state.apiary`; no caller number is accepted.
- **Effective:** rented colonies add weighted hive credit at both flowering tick and harvest.
- **Observable/recoverable:** observability tools disclose contracted hives and field; enabling tool for missing seam.
- **Settled/durable:** seams and contracts persist across ticks.
- **Repeatable/economical:** a second season requires a new contract/seam.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`. Historical stage analysis above is retained.
