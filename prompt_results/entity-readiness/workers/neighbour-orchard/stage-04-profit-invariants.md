# Stage 04 - Profit, invariants and repeatability (stage 8)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Profit, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` runs every tick (`engine/tick.ts:117`).
  The community invariant checks standing ranges and equipment-loan/machine
  consistency (`engine/state/invariants-community.ts:130-200`), and
  `postLedgerEntry` keeps every cash movement balanced (`engine/ledger.ts`).
- Persistence: neighbour standing, complaints, reputation and equipment loans
  live in `FarmState` and carry across the year boundary with no reset;
  a second season reads the same rows.
- Repeatability: trades, donations and complaints are bounded and repeatable;
  the equipment lend/return cycle is repeatable - which is the problem
  (NO-M1): `return_equipment` has no minimum duration and `share_equipment`
  has no cooldown, so the cycle repeats within one day.
- Economics (source arithmetic, not a run): the orchard relationship has no
  production or revenue of its own. Cash flows are trade margins
  (`communityStandingMultiplier` 0.95-1.05 on sale, `communityTermsMultiplier`
  0.95-1.05 inverse on purchase), a max 5,000 c equipment-share fee per lend,
  and 100-1,800 c complaint mitigation. Standing is not a NAV asset
  (`engine/state/community-state.ts` neighbour doc). Whether one seed profits
  from the relationship is undetermined because no 365-day run was executed -
  but the lend/return loop makes it unboundedly profitable by construction,
  independent of seed.
