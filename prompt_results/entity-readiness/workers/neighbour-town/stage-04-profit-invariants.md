# Stage 04 - Profit, invariants and repeatability (stage 8)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Profit, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` every tick (`engine/tick.ts:117`);
  `assertFoodBankIntake` pins the donation cap and receipt uniqueness
  (`engine/state/invariants-community.ts:71-120`); the community invariant
  checks standing and equipment-loan consistency (`:130-200`); ledger postings
  balance.
- Persistence: town standing, complaint count, reputation and donation receipts
  live in `FarmState` and survive the year boundary with no reset; a second
  season reads the same rows.
- Repeatability: donations repeat daily under the reset window; complaint
  mitigation is once per notice; the equipment lend/return cycle repeats
  within a day, which is the TWN-C1 defect.
- Economics (source arithmetic, not a run): the town yields no revenue.
  Donations cost inventory or cash and return only NAV-neutral standing
  (product) or standing plus a `charity` expense (cash). The equipment-share
  fee is the only cash inflow and is unboundedly repeatable (TWN-C1). Whether a
  single seed profits is undetermined - no 365-day run was executed - but the
  lend/return loop makes the relationship unboundedly profitable by
  construction, independent of seed.
