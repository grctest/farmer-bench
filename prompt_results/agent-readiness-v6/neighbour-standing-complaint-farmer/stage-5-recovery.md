# Stage 5 - Recovery

Mitigated drift and timely donations restore standing through the documented path, visible in the next season.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Path exists | Pass | Donations credit standing; investigating a security alarm credits +2 (`community.ts:1156-1167`); mitigated drift avoids future complaints |
| Not double-credited | Pass | Donation transfer ids dedupe (`deriveDonationTransferId`); alarm notices dedupe by id and 7-day window (`1329-1339`) |
| Persists across year | Pass | Standing stored on `NeighbourState`; no seasonal reset |
| Observable | Pass | `get_community` publishes standing, band and priced standing |
| Economical | Pass | Standing gain is capped per day by intake units; cash donations cost real cash |

## Trace

- Engine: `commitDonation` (standing + records) called from the donation handler.
- NAV: `pricedStandingPoints` prevents donated standing from inflating NAV (`community.ts:464-473`; `scoring.ts` `NEUTRAL_STANDING_POINTS`/`STANDING_CENTS_PER_POINT`).
- Source symbol: [[src/farmbench/engine/community.ts#communityReport]]. Evidence class: **source-verified**.

Recovery is functional; a second season starts from persisted standing.
