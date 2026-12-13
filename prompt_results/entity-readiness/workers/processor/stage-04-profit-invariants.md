# Stage 04 - Profit, invariants and repeatability (stage 8)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Profit, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` every tick (`engine/tick.ts:117`);
  reputation scores are clamped and validated; the processing receivable and
  its collection postings balance in `engine/ledger.ts`.
- Persistence: the `processor` reputation record, the scheduled processing
  item and the slot ledger keyed by day/year survive ticks and the year
  boundary; nothing resets them. A second season prices the same standing.
- Repeatability: each processing delivery books its own receivable and slot
  usage; the pickup-day collection removes the item once
  (`engine/market-system.ts:1152-1185`), so a replay cannot pay twice.
- Economics (source arithmetic, not a run): the payout is
  `welfare-adjusted base x transport multiplier x processor price multiplier`,
  with a bounded late-sale haircut, then collected as cash after
  `14 / termsMultiplier` days. Better processor standing raises the payout and
  shortens the lag; better welfare raises the standing. Whether one seed profits
  is undetermined - no 365-day run was executed - and one seed would not
  establish processor profitability anyway.
