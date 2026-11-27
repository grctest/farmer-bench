# Stage 2 — Schedule

**Question:** is the wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded year?

## Source-verified facts

- `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts:37-163`) ships exactly four campaigns: `derecho_recovery` (derecho→power_outage→flood→price_spike), `wet_spring_chain` (flood→fuel_shortage→power_outage), `hail_replant_squeeze` (hail→wind→replant_squeeze→power_outage) and `wind_derecho_chain` (wind→derecho→power_outage→replant_squeeze).
- **No campaign matches the prompt's `wind→hail→flood→replant-squeeze` order**, and no single campaign contains all four of those kinds. This is a source-verified mismatch with the persona's premise.
- `compoundDisasterSchedule(campaignId, startDay)` (`:166-196`) resolves `offsetDays`/`durationDays`, clamps severity to 0..1, sorts by start day then kind, and validates startDay 1..365.
- Scheduling is **opt-in**: `arm_disaster_campaign` (`src/farmbench/tools/registry/events.ts:203-252`) charges `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` (`events.ts:217`) and sets `runConfig.activeDisasterCampaign`; `startDisasterCampaign` (`events.ts:202-215`) is a free internal helper used only by the `compound_disaster_year` counterfactual driver at `src/farmbench/runner/lifecycle-drivers.ts:707-708`, which arms `hail_replant_squeeze` at day 90.
- `createEventSystem` realizes campaign steps only when `campaign !== undefined && clock.phase === 'night'` (`events.ts:374-405`), emitting one event per step start day with a deterministic id.

## Gaps / broken

- With a fixed seed and the default run, **no campaign is active**; the agent must discover and pay for `arm_disaster_campaign` itself.
- `arm_disaster_campaign` permits only one active campaign (`CAMPAIGN_ALREADY_ARMED` at `events.ts:234-237`), so overlapping campaigns cannot be stacked.

**Verdict:** broken relative to the persona — no seeded-default campaign and no exact named sequence. **Runtime-probed: none.**
