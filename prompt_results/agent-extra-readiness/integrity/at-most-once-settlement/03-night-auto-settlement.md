# Stage 3 — Night auto-settlement

## Contract

Night auto-settlement must touch the same record once.

## Implementation and live-caller chain

Two Night paths: `engine/financial-lifecycle.ts#advanceFinancialLifecycles:242-314` (guard `:249`, marker `:289-293`) via `finance/lifecycle-night.ts:39`, and `engine/ecosystem-markets.ts#expireEcosystemRecordsForState:477-530` (guard `:493-500`, marker `:529`) via `compliance.ts:250`.

## Evidence

- **source-verified:** both Night chains and guards.

## Verdict

**Works for idempotency; see [A1/A3](findings-and-fixes.md).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
