# Stage 04 - Profit, invariants and repeatability (stage 8)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Profit, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` every tick (`engine/tick.ts:117`);
  neighbour standing is bounded (`engine/state/invariants-community.ts`), field
  setback distances are bounded (`MAX_FIELD_SETBACK_M` = 1,000,
  `engine/water-rights.ts:1430-1438`), and ledger postings balance.
- Persistence: the creek's standing, complaint count, reputation record and
  field setback distances live in `FarmState` and survive the year boundary.
  A second season reads the same rows; nothing resets them.
- Repeatability: drift complaints and mitigation repeat and are bounded;
  the same complaint notice cannot be answered twice because
  `respond_to_complaint` removes it (`registry/community.ts:1841-1855`).
- Economics (source arithmetic, not a run): the creek yields no revenue.
  Costs are drift complaint standing losses (up to ~18 per complaint), mitigation
  (100-1,800 c), and manure efficacy cuts/violations. The only "benefit" is
  avoiding those costs, plus selling irrigation water through separate water
  rights (not this neighbour). Whether one seed profits is undetermined; no
  365-day run was executed.
