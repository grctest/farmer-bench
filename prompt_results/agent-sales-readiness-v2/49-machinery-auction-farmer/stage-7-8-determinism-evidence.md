# Stages 7-8 - Determinism and settlement evidence

## Stage 7 - Determinism
Rerun with the same seed; is seeded noise reproducible and does the same hammer
settle twice?

| Gate | Evidence | Class |
|---|---|---|
| Pure RNG draw | `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,'auction','machine',machineId), 0)` (`machinery.ts:1860-1866`) | source-verified |
| No wall clock | coordinates are seed/day/year/machine id only | source-verified |
| Same hammer twice | second `settle_machine_auction` hits `AUCTION_CLOSED` (`machinery-auction.ts:143-149`) | source-verified |

**Result: fully functional.** Same seed + day + machine reproduces the same
`noisePct` and gross; settlement is single-shot so the same hammer cannot post
cash twice. Actual byte-level rerun not executed (no harness).

## Stage 8 - Settlement and evidence
Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

| Channel | Evidence | Class |
|---|---|---|
| Cash | `cash` debit on settlement (`machinery-auction.ts:268-277`) | source-verified |
| NAV | machine removed and replaced by cash; machinery bucket drops (`scoring.ts:574-577`) | source-verified |
| Receivables | none posted by this path | source-verified |
| Buyer standing | auction tools do not touch reputation; the docs note dealer paths are standing-neutral (`machinery-labor.md:71`) | source-verified |
| 365-day realization | not run | not re-probed |

**Result: not cosmetic** - the hammer is a real cash conversion, not a notice.
But the economic amount is inconsistent with NAV (MA-1): auction gross omits
the used-sale haircut and hours/age wear that `realisticResaleValueCents`
applies for NAV and direct sale (`machinery.ts:565-580`,
`transaction-friction.ts:127-142`). A 365-day run would therefore book auction
proceeds above the machine's carrying value. Runtime: **not re-probed**.
