# Stage 04 - Profit, invariants and repeatability (stage 8)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Profit, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` every tick (`engine/tick.ts:117`) checks
  lease shape (including a non-empty `landlordId`,
  `engine/state/invariants.ts:1360-1363`) and postings balance in
  `engine/ledger.ts`.
- Persistence: the lease, its `landlordId`, the reputation record and the rent
  installments live in `FarmState`; nothing resets at the year boundary, so a
  second season renews against the same lessor and standing.
- Repeatability: renewals repeat annually, renegotiations are id-unique, and a
  decided request is not settled twice (`ALREADY_DECIDED`,
  `engine/lease-engine.ts:1917-1920`). The repeated request/accept cycle is the
  LH-H1 defect.
- Economics (source arithmetic, not a run): rent is a cost; landlord standing
  enters NAV at 400 c/point (`engine/scoring.ts:437,691-695`) and scales rent
  by `leaseRentMultiplier` and the renegotiation formula
  (`engine/lease-engine.ts:695-720,995-1080`). Accepting a renegotiation at a
  commodity cycle below 1 lowers rent and raises standing; repeating it compounds
  the rent reduction until the offer is no longer accepted. Whether one seed
  profits is undetermined - no 365-day run was executed - but the self-dealing
  loop makes the lease economics artificially favourable independent of seed.
