# Stage 8 - Evidence and settlement

Does the delayed, noisy value reach cash and state, rather than instant ground truth?

**Verdict: Partially functional - reaches soil state; cash effect is indirect and settlement is not observable.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | Night path |
| Reachable | yes | `settleStripTrialsNight` is called every Night (`src/farmbench/engine/finance-system.ts:201`) |
| Executed | yes | `settleSoilTestNitrateCredits(state)` (`src/farmbench/engine/strip-trials.ts:332`) |
| Effective | yes | applies `creditedKgHa` to field soil N once, guarded by `nitrateCreditSettlement` (`soil-test.ts:538-564`) |
| Observable | **no** | `nitrateCreditSettlement` is never surfaced by a tool (grep finds it only in `soil-test.ts`) |
| Settled/durable | yes | stamped on the record and persisted in `field.soilTests` |
| Repeatable | yes | idempotent marker |

## Trace

- Night chain: `finance-system.ts:201` -> `settleStripTrialsNight` (`strip-trials.ts:328`) -> `settleSoilTestNitrateCredits` (`strip-trials.ts:332`).
- Settlement: skips already-settled or unavailable tests, applies `applyNutrientFlux(..., applied: { nitrogenKgHa })`, and stamps `nitrateCreditSettlement` (`soil-test.ts:538-564`).
- Invariant: `assertSoilTestRecord` validates the settlement date is not before availability (`soil-test.ts:653-664`).
- Cash: the test cost is charged at sampling (`field-work.ts:1218-1234`); the nitrate credit reaches cash only indirectly through crop yield, not a ledger entry.
- Evidence class: source-verified.

## What is broken

Settlement is durable but invisible: `get_soil_report` still reports `nitrateCredit` as if it were a prospective credit and never exposes `nitrateCreditSettlement.creditedKgHa/settledAt`. An agent cannot tell a pending credit from one already folded into soil N (SL-4). The credit also lives inside `settleStripTrialsNight`, an unrelated module, so its settlement is coupled to strip-trial plumbing (SL-5).
