# Stage 7 — Per-tick invariant

## Contract

A duplicate id must surface as a fail-fast error at each validated tick.

## Implementation and live-caller chain

`dispatcher.ts:1511-1527` now calls the hub at tool commit and returns `INVARIANT_VIOLATION`; `tick.ts:103`, `facade.ts:307`, `snapshot-storage.ts:344` and `scheduler/index.ts:1268` cover other boundaries.

## Evidence

- **runtime-probed:** an invariant violation injected at tool commit was rejected (see fail-fast ledger probe).

## Verdict

**Fixed.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
