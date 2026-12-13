# Stage 6 - Standing: do `customWorkStandingHit` and `ancillaryDominanceGuard` change live standing?

## Intended

Late/failed custom work should move buyer and community standing; dominance should be guarded.

## Source

- `customWorkStandingHit` live caller: `finance.ts:3080` in `record_ancillary_income`; the hit is applied with `adjustReputation(working, clientId, -standingHit, ...)` (`reputation.ts:208`).
- `accept_custom_job` path: `customJobStanding` (`custom-job-market.ts:110-134`) calls `postCustomWorkStanding` (`community.ts:607-623`, which adjusts reputation **and** neighbour standing) and, for late/failed jobs, also `applyCustomWorkStandingHit` (`finance.ts:200-218`, which adjusts contractor reputation **and** neighbour standing again).
- `ancillaryDominanceGuard` (`ancillary-income.ts:187-197`) is called at `finance.ts:2876`; it raises a dominance notice and blocks only when the phase or season cap is already exhausted (`finance.ts:2880-2886`). The caps themselves already truncate, so the guard is a notice plus a redundant block.

## Assessment

Standing does change in live state. Two defects:

- F4 (medium): on a late/failed `accept_custom_job`, the neighbour standing penalty is applied twice - once with `delta = -hit` in `postCustomWorkStanding`, then again in `applyCustomWorkStandingHit` - so the neighbour is charged `-2*hit`. Fix: apply the hit once (either post the reputation/standing delta or call the hit helper, not both).
- F5 (low): `record_ancillary_income` applies the hit to the raw `clientId` (`neighbour:<id>`), not to the canonical neighbour id or `COUNTERPARTY.contractor`, so the buyer-standing readout (`customWorkBuyerStanding`) does not move for a late job settled through that tool. Fix: canonicalize and route through `applyCustomWorkStandingHit`.

Runtime: not re-probed.
