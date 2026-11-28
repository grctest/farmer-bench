# Stage 7 — Long-season accumulation

## Contract

A seed-1 year of conversions must avoid fractional or unsafe values.

## Implementation and live-caller chain

The hub gates every mutating tool and tick batch; the only known fractional writer is `postharvest.processedKg` where `lotKg` is fractional and below rounded capacity.

## Evidence

- **source-verified + runtime-probed:** conversion probe and hub probe.

## Verdict

**Partial — [Q2](findings-and-fixes.md).**

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
