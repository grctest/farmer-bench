# Stage 2 — Outcome helpers

Question: do `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` have live
callers?

## What works

- **source-verified** All three are called from the dispatcher registry:
  - `contractRollOutcome` in `roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1440`),
  - `contractCancelOutcome` in `cancel_forward_contract` (`advanced-systems.ts:1770`),
  - `forceMajeureClaimStatus` in `claim_force_majeure` (`advanced-systems.ts:1938`).
- **source-verified** `contractRollOutcome` also validates inputs and computes `feeCents`,
  `priceDeltaCents`, `netCents` (`marketing-contracts.ts:1519-1565`).
- **source-verified** `forceMajeureClaimStatus` is also called by `fileForceMajeureRecord` (`marketing-contracts.ts:270-277`) and its results are persisted by the filing tool.

## What is broken

- **source-verified** The helpers' decisions are not fully authoritative: the roll tool re-derives the
  delivery day/year and contract price itself, and the cancel tool re-derives excused status. The
  helpers price but do not own the state transition.

Fix: have each helper return the intended contract patch so the tool applies one authority.
