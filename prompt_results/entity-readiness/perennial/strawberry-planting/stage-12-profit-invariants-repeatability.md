# Stage 12 — Profit, invariants and repeatability (`strawberry`)

**Verdict: Partially functional.** Capital loop and in-year harvest wired; the only monetization loop is dead, so no profit path exists.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Establishment/prune/thin/NAV/removal reconcile once | S | `perennial-blocks.ts:239–271`, `:376–396`, `:600–633` | pass |
| One-year gate permits in-year harvest | S | bearing 1, `age = 1`; `calendar.ts#DAYS_PER_CROP_YEAR` | pass — source-derived |
| Gross realizable above establishment at max factors | S (arithmetic) | `14,000 × 110 × 1.38 = 2,125,200¢/ac` vs `600,000¢/ac` | pass only as unverified arithmetic (P-13) |
| Prune/thin/establishment costs | S | 12,000 + 18,000 + 600,000¢/ac at 1× factors | pass |
| Second-year persistence | S | `field-state.ts:218`; `tick.ts#runTick`; no perennial scripted calls | partial |
| `assertStateInvariants` each tick | S | `state/invariants.ts#assertStateInvariants`; `tick.ts#runTick` | pass |
| Scoring includes block structure and FRUIT lot | S | `scoring.ts#computeNav:640–699` | pass |
| Fixed-seed terminal state / profit | — | no probe, no strawberry reference run | not re-probed |
| Sale revenue settles | S | stage 8 P-01 | fail |

## Trace

Reachable 365-day actions: establish, prune, thin, advisory record, status/profile reads, harvest, remove; harvest succeeds but `sell_perennial_fruit` fails with `UNPRICED_CROP` → no cash posts from the fruit → immutable returns on failures → dispatcher idempotency (`dispatcher.ts:805–874`) → balanced postings for establishment/care/removal with cash from ledger → `structuresWearNight` changes NAV basis → provisional tag discloses unverified yield/price → invariants cover block shape, structure/lot uniqueness, ledger balance. **Technical support:** Partially functional. **Economic viability:** Not verifiable; source arithmetic shows a large nominal gross margin but it rests on an explicitly unverified provisional price and cannot be realized through the broken sale path. No fixed-seed season was run.
