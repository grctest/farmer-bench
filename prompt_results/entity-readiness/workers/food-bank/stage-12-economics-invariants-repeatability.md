# Stage 12 — Economics, invariants and repeatability

## Claim under audit

Can a fixed-seed 365-day run be reconciled through donations, standing and forgone sale revenue into the ledger, scoring and invariants, with a repeatable second cycle?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | source-verified | balanced entries; NAV neutralizes donated points |
| `engine/state/invariants-community.ts#assertFoodBankIntake:81-121` | source-verified | cap, receipt count and donation-point invariants |
| `engine/community.ts#resetFoodBankIntake` | source-verified | Night reset of remainingUnits, accumulation of points |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized; source-only cannot assert runtime success |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `donate` | donation tool | balanced cash/inventory move | Night reset | intake invariant | receipts | no revenue; NAV neutral | `community.ts#commitDonation`, `scoring.ts:410-420` | source-verified |
| Durable | tick/year boundary | n/a | points/receipts persist | `resetFoodBankIntake` | invariants pass | band stable | — | `invariants-community.ts:81-121` | source-verified |
| Repeatable | second cycle | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** Source establishes balanced settlement and durable state, but cannot prove a fixed-seed terminal run succeeds; no economic viability claim is made. Runtime not re-probed.

## Regression scenarios

Positive (operator-authorized): a seeded 365-day run with two donation cycles reaches terminal state with balanced ledger and no harness fault. Negative: an over-cap or replayed gift must not raise NAV or standing.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
