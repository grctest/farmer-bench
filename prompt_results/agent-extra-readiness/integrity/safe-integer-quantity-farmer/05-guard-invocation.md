# Stage 5 — Guard invocation

## Contract

`assertSafeInteger` must be the live guard used before values are stored.

## Implementation and live-caller chain

`core/money.ts#assertSafeInteger:22` is called from `money.ts`, `core/units.ts:191-205`, `engine/financial-report.ts:186-215`, `engine/ledger.ts:185-186`, `engine/state/nav.ts:34,55-58`. The hub instead re-implements the check inline in `assertNonNegative:1359-1374` (`!Number.isSafeInteger(value) || value < 0`).

## Evidence

- **source-verified:** complete caller inventory for both guards.

## Verdict

**Broken — [Q1](findings-and-fixes.md):** the two checks can drift.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
