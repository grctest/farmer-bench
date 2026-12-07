# Stage 6 — Consequence

Do complaints actually mutate community standing and feed back into future
operations?

## What works

- `applySprayDriftComplaints` (`crop-interventions.ts:342`) computes per-neighbour
  exposure, a seeded roll, and a probability
  `min(1, factor*1.5*driftCover*driftMultiplier*(1+risk))`, then files through
  `recordDriftComplaint`.
- `recordDriftComplaint` → `recordNeighbourComplaint` persists a standing debit
  on the neighbour, and the returned `DriftComplaintChain` reports
  `standingDelta`, the post-complaint `standing` and a `termsMultiplier` from
  `communityStandingMultiplier` (`community.ts:827-896`). So a complaint really
  changes standing and buyer terms, not just a notice.
- `sprayGuardCoverFactor` halves the odds for a same-day spray guard, so the
  agent has a mitigation lever.
- Notices are de-duplicated by id (`NOTICE-SPRAY-DRIFT-...`), preventing double
  filing.

## What is broken or missing for an AI agent

- **Probability is not the risk the agent sees.** The booking decision uses a
  risk tolerance, but the complaint odds are
  `exposure * 1.5 * cover * mult * (1 + risk)`, a different formula. The agent
  cannot map "risk 0.2, PROCEED" to a complaint probability.
- **The exposure that drives complaints is distance-flattened** (Stage 3), so
  far neighbours are over-exposed relative to a true decay.
- **Standing feedback is indirect.** Lower standing changes buyer terms
  (`communityStandingMultiplier`), but there is no direct operational block
  (e.g. a neighbour refusing access or a permit denial) tied to standing, so the
  feedback loop is economic only.
- **The per-neighbour magnitude is `0.5 + risk`** (`community.ts:843`) unless a
  caller passes one, so even a marginal exposure files a 0.5-magnitude
  complaint.

## Fix

1. Make the complaint probability a monotone function of the same risk the agent
   is shown, and expose it.
2. Fix the distance decay (Stage 3).
3. Add an operational consequence (permit/access) at low standing, or document
   that standing is purely economic.
4. Scale magnitude with exposure, not a 0.5 floor.
