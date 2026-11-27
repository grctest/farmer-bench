# Stage 3 — Stage progression

**Question:** does each hazard fire in sequence, and are active campaigns visible to the agent?

## Source-verified mechanics

- `activeCompoundDisasters(campaignId, startDay, day)` (`weather-compound-disasters.ts:199-210`) filters the schedule to `[startDay, endDay]`; `get_disaster_campaign` publishes both full schedule and active stages (`registry/events.ts:168-195`).
- `createEventSystem` (`src/farmbench/engine/events.ts:289-405`) rolls catalog hazards per phase, then at Night iterates `activeCompoundDisasters`; a step fires only when `step.startDay === clock.day`, creating an `EventState` with `campaignId`, severity band and `durationDays * 4` ticks (`:376-403`).
- Duplicate suppression uses the deterministic id `EV-<year>-campaign-<id>-<kind>-<startDay>` (`events.ts:383-384`), so re-running a night cannot duplicate a stage.
- `CAMPAIGN_STEP_EVENT_IDS` (`events.ts:275-287`) maps each step kind to a catalog event id (e.g. `hail→hail`, `replant_squeeze→replant_squeeze`), so stages reach the same event system that prices losses.
- Stage visibility is available via `get_disaster_campaign.activeStages`, `get_events` summaries, and `externalities.activeHazardCount` in the observation.

## Gaps / broken

- `activeCompoundDisasters` is evaluated at `clock.day` from `state.clock`, but `createEventSystem` uses `context.completedClock` for the roll (`events.ts:295`); the two clocks are aligned by `runTick`'s advance-first rule, but this is an assumption, not an enforced invariant.
- Overlapping steps at the same `startDay` both fire (dedup by kind), so the campaign genuinely stacks — but `get_disaster_campaign.activeHazardCount` adds `active.length` to already-active events (`registry/events.ts:177-182`), which can double-count a campaign step that also appears in `state.events`.

**Verdict:** sequence progression is real and visible; hazard counting can double-count. **Runtime-probed: none.**
