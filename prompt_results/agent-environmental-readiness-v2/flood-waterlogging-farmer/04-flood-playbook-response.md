# Stage 4 - Flood incident playbook response

Are emergency playbooks exposed, and do they actually change state? **Yes for
assets and losses; the "pump" action and the calibrated flood window are the
weak seams.**

## What works (source-verified)

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.flood`
  publishes three actions - `move_machinery` (3,500c), `sandbag` (2,500c),
  `pump` (3,000c) - with `lossPerDayCents: 22_000` and a 2-day deadline.
- `open_incident`, `respond_to_incident` and `get_incident_status` are
  registered tools (`src/farmbench/tools/registry/emergency-response.ts`), in
  the operations domain, and incidents are also projected into the observation
  (`observe-views.ts` lines ~2185-2221) with alerts (`incidentAlerts`).
- A rolled flood auto-opens a flood incident and the handoff notice names
  `respond_to_incident` (`events.ts` lines ~1102-1143;
  `tests/unit/engine/event-cycle-integration.test.ts` lines ~191-238 pins
  incident + asset damage, committed-artifact).
- Actions are charged to `repairs` behind `incidentResponseOnceKey`, repeated
  actions and unknown actions are refused, containment is all-or-nothing over
  the action list, and an escalated incident charges 1.5x
  (`respondToIncident`, lines ~443-572).
- `advanceIncidentsNight` posts a bounded `losses` charge per missed deadline
  behind `incidentLossOnceKey`, scaled by containment and compound factor, up
  to `MAX_UNMITIGATED_LOSSES = 4` (lines ~622-734), so ignoring a flood costs
  more than responding.
- `applyFloodAssetExposure` charges exposed machines, structures and
  infrastructure at Night while a flood incident is open, once per event id,
  and consumes protection (`infrastructure-assets.ts` lines ~1742-1889).
  `protect_flood_assets` is a registered, id-validating, priced mitigation
  (lines ~1670-1735; `infrastructure.ts` lines ~842-951).
- `EVENT_MAGNITUDES.flood` exists (`events-breadth.ts`) and is reachable in
  `get_events_summary` (display only - see N2).

## Correction to the previous stage doc

The previous report said "a flood event cuts grid power and opens a real
incident (power_outage path)". That is not current behavior: `flood` is not in
`GRID_OUTAGE_EVENT_IDS`, `STORM_OUTAGE_EVENT_IDS` or
`STRUCTURE_DAMAGE_EVENT_IDS` (`events.ts` lines ~413-432). Only storm events and
`power_outage` cut grid power; flood opens a flood incident only.

## Gaps for an agent

- **Calibrated flood duration never reaches the natural event** (H1): rolled
  flood = 12 ticks from the catalog, calibrated band = 70 ticks; the armed path
  uses the band but opens no incident.
- **Protection flags bypass the bounded authority** (M1): the playbook stamps
  `floodSafe`/`floodProtected` on every asset with no ids or horizon, and
  `applyFloodAssetExposure` ignores the horizon stamps anyway. `open_incident`
  has no flood gate, so the flags can be bought on a dry day.
- **Cold-store attestation** (M2): `check_cold_chain` sets `coldStore: true` on
  every structure; that flag halves flood damage and is published as a
  capability, with no equipment truth.
- **`pump` is a paid no-op** (N3): no state effect beyond loss containment, and
  no tool pumps water off a field.
- **Night-onset flood** (N6): the incident opens and assets are exposed in the
  same Night tick, while `respond_to_incident`/`protect_flood_assets` are
  M/A/E-only; the 7-day warning points at `scout_field`, not at the preventive
  tool.
- **`deadlineTick` is decorative** (N9): the event-derived deadline is stored
  and echoed but never read; the loss clock is `openedDay + 2`.
- The `flood` catalog entry is `trigger: weather` but no weather participates in
  its roll (N2).

## Verdict

**Exposed and effective for assets and losses**: responding changes state,
costs 9,000c, and avoids up to 88,000c of unmitigated losses plus asset damage.
The physical flood-mitigation story (duration, pumping, horizon-bounded
protection) is where the seams are.
