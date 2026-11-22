# Stage 6 — Consequence: do complaints mutate standing and feed back into operations?

**Half yes.** Complaints are real state mutations — standing drops, complaint counters increment, notices post — but the feedback into future operations is negligible, and standing deliberately carries no NAV value. Wind-smart behaviour cannot be rewarded through standing in any meaningful way.

## What works

- `recordNeighbourComplaint` (`src/farmbench/engine/community.ts#recordNeighbourComplaint:196-209`) calls `adjustNeighbourStanding(..., -12, clock)` (`:199`) and increments `complaints` (`:203-206`). `adjustNeighbourStanding` (`:170-193`) clamps to 0–100 and stamps `lastInteractionYearIndex`/`lastInteractionDay`. This is genuine state mutation, not a notice-only result. [[lat.md/community-welfare#Community standing]]
- Drift complaints from spray settlement call it directly (`crop-interventions.ts:280`), and the Night event path calls it too (`community.ts:318`, via `finance/lifecycle-night.ts:21`). Complaint notices use distinct ids (`SPRAY_DRIFT_COMPLAINT-...`, `NOTICE-COMPLAINT-...`) so a single event cannot double-dock.
- Standing is observable: `communityStandingBand` (`:62-69`) yields ally/friendly/neutral/strained/hostile, and `get_community`/`get_reputation` publish it (`tools/registry/community.ts:65-121`).
- Standing can be *rebuilt* through real priced tools: `trade_with_neighbour` (+1 buy / +2 sell, `:194,253`), `share_equipment` (+5, `:318`), `donate` (+8 product or up-to-+12 cash, `:390-440`). These post ledger entries, so the relationship has an economic cost of repair.

## What is broken or missing for an AI agent

- **F-07 — standing changes almost nothing.** `communityStandingMultiplier` = `0.95 + standing/1000` (`community.ts:72-74`) spans only 0.95–1.05. Its **only** production use is `neighbourPriceCents` in `trade_with_neighbour` (`tools/registry/community.ts:30-35,156`) — an optional, manual trade tool. A hostile neighbour (standing 0) still pays 95% of base price; an ally 105%. There is no spray-permission, price, yield or NAV consequence. [[lat.md/community-welfare#Community standing]]
- **F-07 — standing is explicitly non-economic.** The module header states relationships "are deliberately not assets: no NAV value, no yield effect" (`community.ts:1-7`), and `get_community`'s description repeats it (`registry/community.ts:114`). `negotiate_lease` discounts rent from **reputation** score, not neighbour standing (`:543-546`). Drift damage therefore cannot move the scoreboard.
- **F-06 — no causal feedback to the agent.** After a complaint, the only agent-visible artifact is a notice; `buildObservation` has no `community`/`complaint` view or alert, so the agent is not steered toward calmer wind windows or repair tools. The `driftComplaintRisk` signal that would predict complaints is dead (stage 5).
- **F-02 — no continuous risk driver for the event complaint path.** `applyCommunityComplaintEvents` is keyed to scripted `eventId`s (`community.ts:270-283`), not to computed wind/distance risk; a windy week produces no complaint unless an event was rolled.

## How to fix

1. Give standing a real economic channel: scale a per-year neighbour good-will dividend, local input price, or custom-work rate by `communityStandingMultiplier` over a wider band (e.g. 0.8–1.2), and include it in `scoreFarmRun` via a NAV bucket; or explicitly document and score `communityStanding` as a conduct metric.
2. Feed `driftComplaintRisk`/live deposition into `applyCommunityComplaintEvents` so a high-risk spray can raise a `neighbour_drift_complaint` event, instead of relying only on scripted events.
3. Add a `community`/`drift` view to `buildObservation` with `standing`, `complaints`, `last complaint cause` and an alert naming `trade_with_neighbour`/`donate` as repair actions.
4. Make `recordNeighbourComplaint` expose a priced consequence (e.g. a one-time good-neighbour payment or future access restriction) at the spray settlement call site so "punish drift damage to standing" has a cash meaning.

## Evidence

`src/farmbench/engine/community.ts:1-7,62-74,141-167,170-209,270-283,289-335`; `src/farmbench/engine/crop-interventions.ts:278-290`; `src/farmbench/engine/finance/lifecycle-night.ts:16-22`; `src/farmbench/tools/registry/community.ts:30-35,65-121,156,194,253,318,390-440,543-546`; `src/farmbench/engine/observe.ts` (no community/complaint view). [[lat.md/community-welfare#Community standing]] [[lat.md/scoring]]
