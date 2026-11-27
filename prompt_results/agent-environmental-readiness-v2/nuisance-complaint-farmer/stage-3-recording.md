# Stage 3 — Recording (nuisance-complaint farmer)

## Design intent

`lat.md/environmental-systems.md#Waste handling` and `lat.md/community-welfare.md#Community standing` require nuisance events to create real complaints that dock standing and leave an auditable history.

## Exposed / reachable / functional — fully ready

- `recordNeighbourComplaint` (`src/farmbench/engine/community.ts#recordNeighbourComplaint:266-283`) applies `complaintStandingDelta(kind, magnitude)` through `adjustNeighbourStanding` and increments the neighbour's `complaints` count. `adjustNeighbourStanding` (`:234-257`) clamps to 0–100 and stamps last-interaction day/year.
- `applyCommunityComplaintEvents` (`community.ts:786-882`) creates complaints for active catalog events (`:805-842`), causal night signals (`:843-877`), wildlife crop damage (`:878`) and security alarms (`:879`), each with a deduplicated notice (`NOTICE-COMPLAINT-*`, `COMPLAINT_*`, `CROP_DAMAGE_COMPLAINT`, `SECURITY_ALARM_COMPLAINT`).
- It has a **live nightly caller**: `communityComplaintsNight` in `src/farmbench/engine/finance/lifecycle-night.ts:17-21` (import at `:9`) runs in the canonical Night finance lifecycle, so complaints settle every simulated day.
- The agent can also file a complaint via `file_complaint` (`tools/registry/community.ts:473-522`), which delegates to `recordNeighbourComplaint` at `:501-504` and mirrors the delta into reputation; and can answer one via `respond_to_complaint` (`:652-734`), which consumes a complaint notice, posts a priced mitigation to `repairs`/`cash` (`:689-704`), restores bounded standing (`:705-711`) and emits `COMPLAINT_RESPONDED`.

## Broken / missing for an AI agent

- `respond_to_complaint` restores `Math.min(12, debit)` (`community.ts:705`), so a magnitude-1.5 complaint (debit up to ~18–27 depending on band) is only partially recovered by one response; a second complaint notice would be needed but the first notice is removed (`:712-714`). Minor economic sharp edge.
- `file_complaint` direction is farm→neighbour (lowers that neighbour's standing); `respond_to_complaint` is neighbour→farm. Both are documented, but a careless agent can confuse them (Low).

## How to fix

Scale restoration to the full `complaintStandingDelta` for the notice's kind/magnitude (bounded by 100), and keep a residual notice when partial restoration occurs so the agent can respond again.
