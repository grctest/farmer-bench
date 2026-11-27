# Stage 12 — Profit, invariants and repeatability (`cherry`)

**Verdict: Partially functional.** Capital loop wired; monetization unreachable, profitability unverifiable.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Establishment/prune/thin/NAV/removal reconcile once | S | `perennial-blocks.ts:239–271`, `:376–396`, `:600–633` | pass |
| No cherry sale in 365 days | S (arithmetic) | bearing 5, `age = 1`; `calendar.ts#DAYS_PER_CROP_YEAR` | pass — impossibility |
| Gross realizable below establishment even at bearing | S (arithmetic) | `10,000 × 90 × 1.38 = 1,242,000¢/ac` vs `2,000,000¢/ac` | pass |
| Second-year persistence | S | `field-state.ts:218`; `tick.ts#runTick`; no perennial scripted calls | partial |
| `assertStateInvariants` each tick | S | `state/invariants.ts#assertStateInvariants`; `tick.ts#runTick` | pass |
| Scoring includes block structure | S | `scoring.ts#computeNav:640–699` | pass |
| Fixed-seed terminal state / profit | — | no probe, no cherry reference run | not re-probed |
| Sale revenue settles | S | stage 8 P-01 | fail |

## Trace

Reachable 365-day actions: establish, prune, thin, advisory record, reads, remove; harvest always `NOT_BEARING` → immutable returns → dispatcher idempotency (`dispatcher.ts:805–874`) → balanced postings with cash from ledger → `structuresWearNight` changes NAV basis → payback alerts disclose capital play → invariants cover block shape, structure/lot uniqueness, ledger balance. **Technical support:** Partially functional. **Economic viability:** Not verifiable; source arithmetic proves no in-year sale and gross realizable below establishment cost. No fixed-seed season was run.
