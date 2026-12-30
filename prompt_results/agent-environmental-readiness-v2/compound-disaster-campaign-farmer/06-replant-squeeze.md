# 06 — Replant squeeze

> Prompt stage: does the final squeeze leave a real, time-bounded replant decision with yield consequences?

## Design intent (from lat.md)

- `lat.md/events-markets.md#Events` — `replant_squeeze` is a shipped catalog event (annual probability
  0.12, 12 ticks); `lat.md/events-markets.md#Event magnitude and breadth` — `EVENT_MAGNITUDES.replant_squeeze`
  is 0.45–1.05.
- `lat.md/compliance-trade.md` — claims and setbacks; `lat.md/weather.md#Climate regimes` — the
  `wind_hail_flood_replant` campaign ends in a replant squeeze.

## Source verification — `source-verified`

What the squeeze does today:

1. **Event**: `replant_squeeze` is a catalog event; via `CAMPAIGN_STEP_EVENT_IDS` a campaign step maps to
   it. It has no direct agronomic yield channel of its own (no agronomy reader keys on the event id).
2. **Incident**: `events.ts` maps a `replant_squeeze` event to an `incidentKind = 'replant_squeeze'`
   and auto-opens it with `{eventId, severity, deadlineTick: expiresAtTick}`.
3. **Time bound**: `INCIDENT_PLAYBOOKS.replant_squeeze` has `deadlineDays: 3`, `lossPerDayCents: 10,000`.
   `advanceIncidentsNight` posts an unmitigated loss per deadline window while the incident stays open,
   up to `MAX_UNMITIGATED_LOSSES = 4`, and escalates it (late cost multiplier 1.5).
4. **Replant decision**: playbook actions
   - `get_replant_advice` (600c), `order_seed` (2,200c) → mints `seed-replant-*` lot of
     `REPLANT_SEED_UNITS` (100) for the failed field's crop (defaults to `corn` when no field has failed),
   - `replant_field` (3,200c) → looks up `fields.findIndex(f => f.cropStand?.stage === 'failed')`;
     resets the stand to `planted`, `gddAccrued: 0`, `cumulativeQuality = REPLANT_YIELD_FACTOR (0.85)`,
     `populationFactor *= 0.85`, consumes 100 seed units. If no failed stand exists it returns `state`
     unchanged.
5. **Yield consequence**: real. A replanted stand restarts at `planted` with a 15% cumulative-quality
   haircut and population haircut; a non-replanted failed stand yields 0 (`crop-valuation.ts` returns 0
   for `failed`).

## Dead / unwired replant seam — `source-verified`

`src/farmbench/engine/water-operations.ts` exports:
- `applyReplantFieldCompletion(state, fieldId, clock)` (line 890),
- `replantFieldWorkOrderAlias(state, fieldId, clock)` (line 907) which returns `NO_FAILED_STAND` when the
  field is not failed.

Neither has any caller in `src/` (verified by grep), and `NO_FAILED_STAND` is not emitted anywhere else.
So the intended work-order-side replant path is dead code; the only live replant path is the incident
playbook action.

## Runtime probe — `runtime-probed`

Seed 1, `hail_replant_squeeze` armed (day 3 replant incident opened; no crop planted yet):

```
field F-001 cropStand -> none
respond_to_incident {action:'replant_field'} -> OK {contained:true, responseScore:0.6}
field F-001 cropStand -> none          (unchanged)
inventory -> seed-replant-0-13-corn qty 100   (minted by order_seed, not consumed)
```

The playbook reports the incident **contained** and charges 3,200c while the field is unchanged.

## Verdict — Broken in part

- The time bound is real (3-day deadline, escalating nightly cash loss).
- The yield consequence is real **only when a field already has a `failed` stand**; the probe shows the
  action can silently no-op while reporting success (F6).
- `replant_field` picks the **first** failed field and ignores any caller-selected field; with a
  multi-field farm the agent cannot choose which field to replant.
- The work-order replant alias (`water-operations.ts`) is dead code (F9).
- The squeeze has no agronomic effect of its own; its only teeth are the incident loss clock and the
  replant playbook.
