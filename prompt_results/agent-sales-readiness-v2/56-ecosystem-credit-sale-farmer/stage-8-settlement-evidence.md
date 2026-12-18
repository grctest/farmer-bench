# Stage 8 - Settlement and evidence over a 365-day season

- Status: **partial**. Cash lands only through the manual sale; NAV carries unsold credits; buyer standing never improves; the automatic path never runs.
- Evidence: source-verified; two pure-function probes. No fixed-seed dispatcher probe was executed (operator compute constraint), so this is a static whole-season trace rather than a session transcript.

## The traced loop (year 0, 40-acre opening field F-001)

| Step | Tool / symbol | Observed effect |
|---|---|---|
| 1. File practice evidence | `file_log_entry` -> `fileOperationsLog` (`operations-log.ts` lines 199-248) | appends `filedByAgent: true` entry with target field |
| 2. Enroll | `enroll_ecosystem_market_season` (`programs.ts` lines 1515-1710) | checks field, acres, practice evidence, duplicate, stacking, CRP; posts registry fee to `professional_fees`/`cash` |
| 3. Verify | `verify_ecosystem_credits` -> `verifyEcosystemCreditsFromState` (`advanced-systems.ts` line 2258; `ecosystem-markets.ts` lines 633-744) | re-checks evidence, crop eligibility, stacking, CRP, once key; sets `verified`, credits, quote |
| 4. Sell | `settle_ecosystem_credits` (`advanced-systems.ts` lines 2294-2396) | posts `cash`/`other_income`, writes marker |
| 5. NAV | `ecosystemCredits` bucket (`scoring.ts` lines 908-909) | carries value before sale, drops after |
| 6. Exit | `cancel_ecosystem_enrollment` (`programs.ts` lines 1715-1836) | posts fine, docks processor standing |

Static result: steps 1-5 succeed on the manual path; step 6 works only for a verified record and is always priced as a permanence breach in-season.

## What works

- Manual sale: evidence -> verification -> cash is a complete, once-keyed path with a real NAV bucket and a priced clawback.
- No double payment between paths: one once key and one marker are shared by the manual tool and both Night paths (`ecosystem-markets.ts` lines 434-472; `ledger.ts` lines 169-174).
- Caller prices are never authoritative (stage 3).

## What is broken or missing

1. **No automatic settlement in-season** (stage 4/6): both Night paths are unreachable, so the season's only cash path is manual and the one-season contract's stated purpose fails.
2. **No receivables and no positive buyer standing**: value is NAV or cash only; the program/registry has no standing relationship, and the only standing move is a negative processor hit on cancellation.
3. **One record per field-year** (`ecosystemStackingConflict`) on a one-field opening farm means one credit sale per season unless land is acquired; and a mis-enrolled record blocks that field for the rest of the season (stage 5).
4. **Evidence is agent-written**, not machine-corroborated (stage 2), and the ops-log retention window is 120 entries.
5. **No program terms or evidence status are observable** before enrollment (stage 1); the sales slice is pruned 12th of 18.
6. **Rejection is terminal**; the fee is sunk and the record never expires.

## Verdict for the lens

The credit *sale* (manual) is real and profitable in-season - on the opening 40 acres the water-quality programme alone quotes roughly 480 credits at 900c against a 10,000c fee - and the credit value is scored in NAV. The credit *verification-to-settlement pipeline* as a two-path, expiring, clawback-aware system is only half live: automatic settlement and expiry are inert in a 365-day attempt, the clawback is over-priced, and the orientation/evidence surfaces do not tell an agent what it needs to act correctly.

## Fix priority

1. Make the one-year term end inside the season (or settle at the horizon), then exercise expiry in the reference year.
2. Allow cancelling unverified records and base clawback on settled cash.
3. Publish program terms/evidence status and accept machine-backed evidence.
