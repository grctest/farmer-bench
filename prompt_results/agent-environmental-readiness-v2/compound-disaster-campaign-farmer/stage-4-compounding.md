# Stage 4 — Compounding

**Question:** do overlapping hazards amplify through a compound factor rather than summing or being ignored?

## Source-verified mechanics

- `compoundEventFactor(activeCount)` (`src/farmbench/engine/events.ts:813-819`): `1` when `activeCount <= 1`, else `min(2, 1 + (activeCount - 1) * 0.25)`. This is multiplicative amplification, not summation.
- `createEventSystem` computes it from `alreadyActive + triggered.length` and stamps every new event with `compoundFactor` (`events.ts:407-416`).
- `eventLossCents` (`src/farmbench/engine/events-breadth.ts:121-142`) multiplies `exposure × eventMagnitude × min(2, compoundFactor)`; the generator uses it for priced event losses (e.g. `fire` at `events.ts:421-427`).
- `get_disaster_campaign` publishes the same factor to the agent (`registry/events.ts:193`); the observation publishes `externalities.compoundFactor` (`observe-views.ts:1370-1378`).
- `eventMagnitude` (`events-breadth.ts:56-67`) returns the midpoint of a per-family band and ignores its `severity` argument whenever a band exists, capped at 1.5.

## Gaps / broken

- The factor is applied to **catalog event losses**, but `INCIDENT_PLAYBOOKS.lossPerDayCents` in `advanceIncidentsNight` (`emergency-response.ts:429-432`) is charged without any `compoundFactor`, so two stacked incidents do not amplify through the incident channel.
- Campaign step severities (`weather-compound-disasters.ts:24`) are converted to high/medium/low bands (`events.ts:395-400`), then `eventMagnitude` uses only the midpoint — the prompt's "each stage carries a reachable magnitude" holds as an observation row, not as a severity-scaled loss.

**Verdict:** works for event losses; incident losses and stage severity do not compound. **Runtime-probed: none.**
