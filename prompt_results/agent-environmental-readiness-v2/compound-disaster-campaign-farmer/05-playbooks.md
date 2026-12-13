# Stage 5 - Playbooks

**Contract:** are incident playbooks reachable and do they produce real response actions (scouting, claims, replanning)?

**Result:** yes. Campaign events auto-open typed incidents, and `respond_to_incident` executes named playbook actions that charge cash, mutate assets and reduce unmitigated losses. Two asset-effects are loosely targeted (F-07), and one replant entry is dead code (F-06). No runtime probe was run.

## Source chain

- Playbooks: `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:40-157`) defines
  `barn_fire`, `flood`, `animal_escape`, `chemical_spill`, `power_outage`, `hail`, `wind` and
  `replant_squeeze`, each with actions, per-action cost, `lossPerDayCents` and `deadlineDays`.
- Auto-open: `createEventSystem` maps event ids to incident kinds and calls `openIncident`
  (`src/farmbench/engine/events.ts:1112-1145`), which records a high-severity notice and an
  incident with `eventId`, `severity` and `deadlineTick` (`emergency-response.ts:361-426`).
- Response: `respond_to_incident` (`src/farmbench/tools/registry/emergency-response.ts:47`) ->
  `respondToIncident` (`emergency-response.ts:440-560`): validates the action, charges its cost
  through a once-keyed ledger entry, records the action, marks the incident contained when all
  actions are done, and applies the asset effect.
- Asset effects: `applyPlaybookAssetEffect` (`emergency-response.ts:188-290`) - flood moves
  machinery to high ground, replant orders seed / replants the stand, and others record the action.
- Unmitigated loss: `advanceIncidentsNight` (`emergency-response.ts:619-731`) posts
  `lossPerDayCents * (1 - containment*0.75) * compoundFactor` every `deadlineDays`, at most
  `MAX_UNMITIGATED_LOSSES` (4), with once-keys and marker healing.
- Alerts: `incidentAlerts` (`emergency-response.ts:734-760`) with remaining actions and a deadline.

## What works

- Playbooks are consumable into real actions, not notices: each action posts a priced ledger entry and at least one mutates state (flood machinery, replant stand, seed lot).
- Repeating an action is refused, and the ledger once-key prevents double charging across a dropped record.
- Late response is priced: escalated incidents charge 1.5x the action cost (`emergency-response.ts:470-478`).
- Ignoring an incident posts recurring losses with the compound factor, so it is not free.
- Alerts name the enabling tool and the remaining actions.

## What is broken or missing

1. **F-07 - replant asset effects are not targeted.** `replant_field` finds the first failed stand (`emergency-response.ts:217-220`) and consumes any `seed-replant-*` lot (`:239-243`), regardless of the incident's field or the failed crop. With two failed fields or a leftover lot from another crop, the action can replant the wrong field or spend the wrong seed.
2. **F-06 - dead replant alias.** `applyReplantFieldCompletion`/`replantFieldWorkOrderAlias` (`src/farmbench/engine/water-operations.ts:813-846`) have no production caller; only a test calls the alias. The live replant paths are the playbook action and the planting tool's `replant` flag.
3. **The recorded `deadlineTick` is not the escalation authority.** `advanceIncidentsNight` uses `openedDay + profile.deadlineDays` (`emergency-response.ts:643-658`), ignoring the event-derived `deadlineTick` stored at open (`:380-390`).
4. **No per-incident field binding.** `IncidentState` stores `eventId` but not a field id, which is the root of F-07.

## Fix

- Bind the incident to a field (add `fieldId` at open from the event or the worst affected field) and use it in `applyPlaybookAssetEffect`; match `lot.productId === 'seed-' + failedCropId` and refuse with a code when no matching lot exists.
- Delete the dead alias or wire it to a tool.
- Use `deadlineTick` (falling back to `deadlineDays`) for escalation.

## Regression scenarios

- **Positive:** a corn seed lot is not consumed by a soybean replant, and an incident opened for field B replants field B even when field A failed earlier.
- **Negative:** a matching lot is still consumed exactly once, and an all-actions-complete incident still becomes `contained` with the same ledger cost.
