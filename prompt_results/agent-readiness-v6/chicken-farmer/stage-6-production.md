# Production — chicken farmer

**Verdict: Partially functional — production math live but registration seam hidden (CHK-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Production | `layerProductionFactor:475`, photoperiod/molt multipliers | live for registered cycles | source-verified |
| Egg accrual | state-derived quality, feed/water cover, mortality | live nightly | source-verified |
| Registration seam | `herd.poultryCycle` presence | not surfaced in status (CHK-04) | source-verified |
| Housing pressure | `checkHousingCapacity` | live | source-verified |
| Alerts | `buildObservation` publishes actionable alerts | live | source-verified |

## Trace

The live tick consumes persisted poultry state and publishes alerts, but an unregistered flock silently loses the light/molt multipliers because registration is hidden state (CHK-04).

## How to fix

Expose a `registered` flag and an enabling tool to register when false.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
