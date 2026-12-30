# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**Real at day 1; the full 365-day season is not evidenced (budget gap).**

Every age/condition action mutates persisted state immediately:
`repair_machine` debits cash and rewrites condition/resale; `sell_machine` posts
cash, credits the asset, and removes the machine; `computeNav` reads the new
`resaleValueCents` on the next call. There is no nightly completion pass that
could make any of it cosmetic.

Seed-1 evidence, all at day 1:

| Channel | Observed |
|---|---|
| Cash | sale +421,500c; dealer repair −67,500c / −118,125c |
| Ledger | balanced postings (`cash`/`equipment`/`other_income`); repair `repairs` debit |
| NAV | sale −28,500c (fees); repair **+36,346c / +63,606c** |
| Receivables | none — machine sales settle to cash immediately |
| Buyer standing | none — dealer paths are standing-neutral (`reputation.ts#COUNTERPARTY` has no `dealer` key) |

## Season gap

No 365-day loop was run. A single `end_phase { wake_in_days: 30 }` call was
started to test clock-driven wear and age; it did not return within ~60s and was
killed, so clock-advance simulations are too slow for an in-budget probe. The
mechanism is not tick-gated (machine NAV is read directly from persisted resale),
so the day-1 evidence is representative, but a full-year claim is **unsupported**
by this report rather than contradicted.

Worked-hours wear could not be exercised in-budget either: it requires a full
field operation work order to complete over ticks. The wear maths
(`applyMachineWear`, `withRecomputedResale`) is source-verified to reduce
condition and resale, and the round-trip `hours → condition → resale → NAV` is
verified for condition and NAV.

## What is broken / blocker

- **Blocker:** no 365-day fixed-seed season probe was executed; the process was
  too slow for the allotted time (30-day sleep did not finish in ~60s).
- Buyer standing is deliberately not part of this loop, so "buyer-standing
  effect" is not a gap in this mechanic but a design choice for dealer paths.

## Fixes

- None for the landing itself. For budget: add a fast-forward/headless
  simulation path or a shorter probe harness so a 365-day season check is
  feasible, and record the perf cost of `end_phase` multi-day sleeps (a 30-day
  sleep exceeding ~60s is itself worth profiling).

## Evidence

| Claim | Evidence |
|---|---|
| Cash/NAV move immediately | `runtime-probed` (`--seed 1`) |
| No receivables on sale | `source-verified` — `sell_machine` posts cash |
| No standing write on dealer paths | `source-verified` — `reputation.ts#COUNTERPARTY` |
| 365-day season not run | blocker — 30-day sleep killed after ~60s |
