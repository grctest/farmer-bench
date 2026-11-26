# Stage 12 — Profit, invariants and repeatability (`grape`)

**Verdict: Partially functional.** Capital loop wired; monetization unreachable and profitability unverifiable.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Establishment, prune/thin, NAV, removal post once | S | `perennial-blocks.ts:239–271`, `:376–396`, `:600–633` | pass |
| No grape sale in 365 days | S (arithmetic) | bearing 3, `age = 1` in year 0, `calendar.ts#DAYS_PER_CROP_YEAR` | pass — impossibility |
| Gross realizable below establishment even at bearing | S (arithmetic) | `8,000 × 80 × 1.38 = 883,200¢/ac` vs `2,200,000¢/ac` | pass |
| Second-year age/history/structure persistence | S | blocks live on `state.fields` (`field-state.ts:218`); `tick.ts#runTick`; driver has no perennial calls | partial |
| `assertStateInvariants` each tick | S | `state/invariants.ts#assertStateInvariants`; `tick.ts#runTick` | pass |
| Scoring includes block structure | S | `scoring.ts#computeNav:640–699` | pass |
| Fixed-seed terminal state / profitability | — | no probe, no committed grape reference run | not re-probed |
| Sale revenue settles | S | stage 8 P-01 | fail |

## Trace

Reachable 365-day actions: establish, prune, thin, advisory record, status/profile reads, remove; harvest always `NOT_BEARING` → immutable state returns → dispatcher idempotency (`dispatcher.ts:805–874`) prevents replay → balanced ledger postings with cash recomputed from ledger → `structuresWearNight` changes NAV basis over time → payback alerts disclose a capital play → `assertStateInvariants` covers block shape, structure/lot uniqueness and ledger balance. **Technical support:** Partially functional. **Economic viability:** Not verifiable; source arithmetic proves no in-year sale and a gross realizable value far below establishment cost. No fixed-seed season was run.
