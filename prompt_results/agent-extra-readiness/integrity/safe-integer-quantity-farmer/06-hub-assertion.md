# Stage 6 — Hub assertion

## Contract

`assertStateInvariants` must scan every quantity and money field on each commit.

## Implementation and live-caller chain

`assertStateInvariants:113 → assertNonNegative:1244-1374` scans inventory quantity/value, finance, machinery, livestock, apiary, ledger accounts and work orders; `assertFinance`/`assertLedger` cover money. Tool commits now call the hub (`dispatcher.ts:1513`).

## Evidence

- **runtime-probed:** hub rejected a fractional inventory lot (`quantity=1000.5`).

## Verdict

**Works for canonical fields.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
