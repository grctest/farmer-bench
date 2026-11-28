# Stage 2 — Tool commit boundary

## Contract

Each mutating tool must commit through the hub and surface rejection on invalid input.

## Implementation and live-caller chain

`dispatcher.ts#invokeToolCore` now validates `nextState` at `:1511-1527` (after owner-exposure and bait rewrites) and returns `rejectedToolEnvelope(..., 'VALIDATION_ERROR', {reason:'INVARIANT_VIOLATION', message})` (`:1515-1526`).

## Evidence

- **runtime-probed:** seed 1, `finance.cashCents = ledgerCash+1`, `soil_test` → `ok:false`, `code:VALIDATION_ERROR`, `reason:INVARIANT_VIOLATION`, message `ledger cash must equal the finance cash balance`.
- **source-verified:** `assertStateInvariants` import at `dispatcher.ts:50`.

## Verdict

**Fixed.** The stale claim that tool commits bypass the hub is no longer true ([residual F3](findings-and-fixes.md) covers the identity-only edge).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
