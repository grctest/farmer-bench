# Stage 5 - Solvency

Verdict: **partially functional**.

The overdraft distress fee is balanced, once per crop year, and NAV reads the
same debt and cash it posts. The terminal outcomes are not a single authority
inside this seam, and the distress path bypasses the shared rating helper.

## Evidence matrix

| Item | Value |
| --- | --- |
| Engine authority | `applyOverdistress` -> `applyOverdraftDistress` `src/farmbench/engine/credit.ts:579` |
| Trigger | cash < 0 AND debt >= operating line AND `negativeCashDays >= 3` (`credit.ts:583-592`) |
| Once guard | `distress_fee:<yearIndex>` marker (`credit.ts:595-598`, `:624-631`) |
| Fee | `OVERDRAFT_DISTRESS_FEE_CENTS` 10,000, `fines` debit / `cash` credit (`credit.ts:442`, `:599-615`) |
| Night caller | `covenantsNight` `src/farmbench/engine/finance/lending-night.ts:180` |
| NAV basis | `computeNav` `src/farmbench/engine/scoring.ts`, called with the post-charge state at `lending-night.ts:178,194` |
| Bankruptcy authority | `bankruptcyReason` `src/farmbench/engine/scoring.ts` (shared gate, per `finance.md`) |
| Evidence class | source-verified |

## Trace

1. `covenantsNight` checks covenants, rolls the line, then applies distress,
   then recomputes NAV for the insolvency counters (`lending-night.ts:178-194`).
2. The fee posting is balanced: 10,000 debit to `fines`, 10,000 credit to
   `cash`; no cash is minted (`credit.ts:599-615`).
3. The year marker makes it idempotent within a year, so the historical CLN-01
   "overnight compounding" cannot be reproduced from this source: **source-verified
   once per year**. Not re-probed.
4. The rating downgrade is written inline rather than through
   `applyCreditRatingEvent` (`credit.ts:624-631`), a drift risk (CLS-03).

Terminal outcome: `bankruptcyReason` is the shared gate; this seam contributes
cash, debt and NAV without inventing a second bankruptcy rule.
