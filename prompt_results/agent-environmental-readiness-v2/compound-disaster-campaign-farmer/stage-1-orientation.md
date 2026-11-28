# Stage 1 — Orientation: does the agent see the scheduled campaign and its stages?

Purpose: the agent needs the campaign schedule, active stages and overlap factor before hazards land. **Verdict: the read surface exists; its hazard count can be inflated.**

## Design intent

`lat.md/events-markets.md#Events`:25 describes multi-day hazard sequences; `lat.md/tool-domains.md#Registry groups`:9 lists event tools; `lat.md/weather.md#Climate regimes`:37 frames the baseline.

## Source verification

- `tools/registry/events.ts:150-190` `get_disaster_campaign` returns `active`, `campaignId`, `startDay`, full `schedule`, `active` stages and `activeHazardCount` `[source-verified]`.
- `engine/observe-views.ts:1380` resolves the campaign id from `state.runConfig?.activeDisasterCampaign` for observation `[source-verified]`.
- `activeHazardCount` sums live events and schedule stages (`registry/events.ts:177-182`), double-counting fired steps (M6) `[source-verified]`.

## What works

A registered read-only tool exposes the whole schedule and current stages, so an agent can see which hazard is active today and plan responses.

## What is broken or missing for an AI agent

- **M6:** the overlap factor displayed to the agent is computed from a double-counted hazard total `[source-verified]`.
- **H1:** on an unarmed seeded run, the tool reports `active: false` and only `availableCampaigns`; the prompted sequence is not among them `[source-verified]`.

## How to fix

Deduplicate the hazard union and ship/arm the prompted campaign. See `findings-and-fixes.md` M6, H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
