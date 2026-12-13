# Stage 4 - Flood incident playbook response

Goal: emergency playbooks are exposed and actually change state.

Status: **works, with one no-op action.**

## What works

- Flood events auto-open a `flood` incident on the Night tick and publish an
  `INCIDENT_FLOOD_OPENED` handoff notice naming `respond_to_incident`
  (`src/farmbench/engine/events.ts:1107`-`1145`).
- `INCIDENT_PLAYBOOKS.flood` publishes three priced actions - `move_machinery` 3,500c,
  `sandbag` 2,500c, `pump` 3,000c - with a 22,000c/day unmitigated loss and a 2-day deadline
  (`src/farmbench/engine/emergency-response.ts:51`-`64`).
- `respondToIncident` (`emergency-response.ts:440`) validates the incident and action,
  refuses duplicates, posts the cost once behind `incidentResponseOnceKey`, refuses without
  cash, and marks the incident `contained` when every action is done (`:493`-`499`).
- Two actions have real settlement effects: `move_machinery` sets `floodSafe` on machines and
  `sandbag` sets `floodProtected` on structures (`:254`-`272`), which
  `applyFloodAssetExposure` consumes to spare them from Night flood damage
  (`src/farmbench/engine/infrastructure-assets.ts:1752`-`1823`).
- Missing the deadline posts one loss charge and escalates the incident
  (`emergency-response.ts#advanceIncidentsNight`, `incidentLossOnceKey`), and a late action
  costs 1.5x (`:470`-`474`).

## What is broken or missing

- **`pump` changes nothing.** `applyPlaybookAssetEffect` has branches for `move_machinery`
  and `sandbag` but none for `pump`, so it falls through to `return state`
  (`emergency-response.ts:254`-`276`). The agent pays 3,000c for a label. The only real effect
  is that completing the action improves `incidentContainmentFraction`
  (`:178`-`185`) and therefore lowers the unmitigated loss if the deadline is missed.
- Protection flags are consumed on the first flood Night and cleared
  (`infrastructure-assets.ts:1777`-`1790`), so a multi-night flood needs the agent to redo
  actions - correct but not disclosed by the playbook text.
- The calibrated major-flood duration (17.5 days) is applied only to armed campaign floods,
  while natural floods keep the catalog 12 ticks (`events.ts:370`-`373`); the
  `lowlandYieldLoss` band is never read (FLO-02).

## Fix

Give `pump` a real effect in `applyPlaybookAssetEffect`: reduce the field's persisted
`drainage.pondDepthMm` and/or add a bounded drainage-hour credit for the flood's duration, and
charge it through the same once key. Use `majorFloodDurationTicks` for every flood event, and
price `lowlandYieldLoss` through `applyFloodAssetExposure` or a stand-loss term.

Positive regression: each paid action moves a state field the settlement reads, and a flood
event's duration matches the calibrated band.

Negative regression: non-flood playbooks and the once-key ledger behavior are unchanged.
