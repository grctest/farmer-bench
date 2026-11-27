# 05 — Night finance settlement order

**Gate fires: YES (source-verified ordering). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/finance-night.md#Night finance internals`: ordered Night passes; `lat.md/finance.md#Night settlement`: penalties/interest posted once, no negative-NAV leak.

## Observed implementation

- `src/farmbench/engine/finance-system.ts:89` — `createFinanceSystem` is the composition root. Header (`:3-7`, `:79-86`) states the subsystem order is the **ledger-posting and hash order**, explicitly warning not to reorder without a golden-hash review.
- Imported subsystems (`:12-52`) include `compliance-night`, `household-night`, `insurance-night`, `lending-night`, `lifecycle-night`, `obligations-night`, `payroll-night`, `tax-audit-night`, `transfers-night`.
- `src/farmbench/engine/finance/obligations-night.ts:311` — application-keyed idempotency makes a repeated Night pass a no-op ("the application key makes a repeated Night pass idempotent").
- `src/farmbench/engine/state/nav.ts` and `scoring.ts:757,968` provide NAV/bankruptcy checks; `assertStateInvariants` (`state/invariants.ts:104`) runs on tick close (`engine/tick.ts:102-104`) to catch non-negative-state violations.

## Assessment

Ordering is fixed in one composer, repeated passes are keyed, and invariants are asserted at tick close. No double-post or negative-NAV leak found by source inspection. No runtime probe of an actual Night close was run.
