# Stage 6 - Standing

Do `customWorkStandingHit` and `ancillaryDominanceGuard` change buyer/community standing in live state?

## What the design docs say

- `lat.md/community-welfare.md` (Community standing / Counterparty reputation): `adjustNeighbourStanding` applies neighbour effects, `recordNeighbourComplaint` docks standing, and reputation adjusts prices and terms per counterparty. The doc contains **no** custom-hire section.
- `lat.md/scoring.md`: `environmentalQualityBreakdown` prices neighbour standing as a signed NAV bucket.
- `lat.md/enterprise-economics.md`: standing moves through `postCustomWorkStanding`, `recordCustomWorkSale` or `applyCustomWorkStandingHit`.

## What the code does

Two stores define "standing": `neighbours[].standing` (community, priced into NAV at `src/farmbench/engine/scoring.ts:629-655`) and `reputation.counterparties[key].score` (prices and terms, read for custom hire through `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` at `:153-214`).

Record path (`record_ancillary_income`):

- On late/failed work it calls `adjustReputation(working, clientId, -standingHit, ...)` (`finance.ts:3203-3212`).
- `clientId` is the raw caller string (default `'custom_work_client'` at `finance.ts:2921` is unreachable on this branch, because late/failed work must name a known neighbour at `:2922-2939`). The hit therefore lands on whatever spelling the caller used: `neighbour:neighbour-hansen` matches the key `recordCommunityReputation` writes (`reputation.ts:443-458`), while a bare `neighbour-hansen` creates a different row. `adjustReputation` accepts any non-empty id and creates a record (`reputation.ts:196-249`).
- `neighbours[].standing` is never adjusted on this path, and the contractor key that `quote_custom_job` shows (`custom-job-market.ts:303`) and the observation's `buyerStanding` (`observe-views.ts:1845` via `customWorkBuyerStanding`) reads is never moved.
- The canonical helpers exist but are not called: `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit` (202-220) and `src/farmbench/engine/community.ts#postCustomWorkStanding` (749-765).

Market path (`accept_custom_job`):

- `customJobStanding` first calls `postCustomWorkStanding`, which applies `delta` to reputation *and* to `neighbours[].standing` (`custom-job-market.ts:114-121`; `community.ts:749-765`).
- For a late/failed job it then calls `applyCustomWorkStandingHit`, which applies `-hit` to contractor reputation and `-hit` to the **same neighbour standing again** (`finance.ts:202-220`). One failure therefore docks neighbour standing twice (hit 30 -> -60) and contractor once.
- The hit is computed inline as `max(1, round(daysLate + (completed ? 0 : 2)))` (`custom-job-market.ts:422`) instead of `customWorkStandingHit` (`ancillary-income.ts:165-175`), which returns 30 for an uncompleted job. The two live paths disagree: a failed job docks 2 on the market path and 30 on the record path.
- `adjustNeighbourStanding` is a no-op for an unknown neighbour id (`community.ts:550-573`), but `adjustReputation` still creates a record for it.

`ancillaryDominanceGuard`:

- It returns a boolean only (`ancillary-income.ts:183-193`); `record_ancillary_income` uses it to set `dominanceTripped`/`dominanceBlocked` and to post a notice (`finance.ts:3001-3018`, `:3165-3182`). It changes no standing and blocks nothing. `tests/unit/engine/waste-rumour-ancillary.test.ts:197-232` pins that behaviour.

## Verdict

Broken. The record path's standing hit reaches no priced authority; the market path double-docks neighbour standing. The dominance guard is a notice, not a standing or settlement authority.

## Findings

- F57-05 (high): record-path standing bypasses canonical authorities.
- F57-06 (high): neighbour standing double-docked on the accept path.
- F57-16 (medium): standing-hit formulas diverge.
- F57-18 (low): dominance guard is notice-only.

## Fixes

1. Route every custom-work outcome through one function that (a) validates the client against `neighbours`, (b) adjusts `neighbours[].standing` once through `adjustNeighbourStanding`, and (c) adjusts `COUNTERPARTY.contractor` reputation once through `adjustReputation`.
2. Remove the duplicate `adjustNeighbourStanding` leg from `applyCustomWorkStandingHit` or from `postCustomWorkStanding` - only one may own the neighbour store.
3. Use `customWorkStandingHit` on both paths.
4. Reject late/failed settlement that names no real neighbour (the record path already does this at `finance.ts:2922-2939`).
