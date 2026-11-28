# Stage 8 — Evidence and settlement

## Contract

Delayed, noisy value must reach cash/state rather than instant ground truth.

## Implementation and live-caller chain

Only the $15×composites fee reaches the ledger (`field-work.ts:839-855`, cash at `:881`). The credit path at `:901-907` is unreachable at submit, and no Night system consumes it. `get_soil_report` (`observe.ts:884-1016`) surfaces status, age, warnings, samplingConditions, credit and IDW as read-only data.

## Evidence

- **runtime-probed:** seed 1 submit changed cash only by the fee; credit application value 0.
- **source-verified:** tick system list and absence of a settling system.

## Verdict

**Broken — [S1](findings-and-fixes.md):** season-level evidence is the fee plus advisory text, not a settled nutrient/NAV effect.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
