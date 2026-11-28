# Stage 1 — Orientation

## Contract

Observation tools must surface quantities and money fields with units.

## Implementation and live-caller chain

`buildObservation` (`engine/observe.ts:2280`) and domain reads expose inventory lots, `finance.cashCents` and ledger accounts; units are carried on lot records (`unit`, `quantity`).

## Evidence

- **source-verified:** observation and registry tool definitions.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
