# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- `INCIDENT_PLAYBOOKS` is a closed, per-kind table with distinct actions, costs, deadlines and losses.
- `respondToIncident` charges each action once, rejects duplicates, and applies real asset effects (`applyPlaybookAssetEffect`).
- `advanceIncidentsNight` is called from the Night pass (`labor-system.ts:498`) and posts overdue losses once per deadline key with a 4-loss bound.
- `incidentContainmentRate` is published by `get_incident_status`.
- `scoreEventResponse` has no ledger or state consumer.
- `open_incident` is a public, caller-triggered tool with no active-event requirement.

## Not verified

- Runtime loss amounts and cash trajectory for seed 42 (no dispatcher probe).
- Whether an agent would actually choose to open incidents without a world trigger - a behavioral question, not run.

## rg queries used

- `openIncident|advanceIncidentsNight|incidentContainmentRate|scoreEventResponse|respondToIncident` in `src/farmbench`

## Evidence summary

Source-verified: 3 findings (1 Medium, 2 Low). No runtime-probed claims.

## Verdict

Partially functional - response, containment and loss settlement are real; the trigger is agent-invented and the response grade is advisory.

## Enhancement pass

Re-verified against current `src/farmbench` (no dispatcher probe, no `bun test`, no lat CLI):

- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:36-151`), `openIncident` (`357-422`), `respondToIncident` (`425-530`), `advanceIncidentsNight` (`557-650`), `incidentAlerts` (`653-679`), `incidentContainmentRate` (`682-689`), `MAX_INCIDENTS`/`MAX_INCIDENT_ACTIONS`/`MAX_UNMITIGATED_LOSSES` (`157-162`).
- Tool registry `emergencyResponseToolEntries` (`src/farmbench/tools/registry/emergency-response.ts:19-119`): caller-driven open at `29-41`, `responseBasis: 'event'` at `91`, containment readout at `113`.
- World-driven incident handoff `src/farmbench/engine/events.ts:1096-1137` (descriptor at `1117-1121`).
- Night caller `src/farmbench/engine/labor-system.ts:498`; state invariants `src/farmbench/engine/state/invariants-extra.ts:1771-1792`.
- `scoreEventResponse` (`src/farmbench/engine/events.ts:1376-1393`) has no consumer outside the registry tool.
- `addInfoDays`/`infoDate` exist at `src/farmbench/engine/info-state.ts:296-316` for the F113-03 fix.

Dispositions: F113-01 Confirmed (with a provenance-claim correction), F113-02 Confirmed, F113-03 Corrected (scope: response-time re-anchor at `511`), NEW-01 New (escalation reset at `461-466`). Counts: confirmed 3, corrected 1, invalidated 0, new 1.

Could not re-verify: runtime cash/loss trajectory, the agent's incident-opening behavior, and whether any external consumer reads `containmentPct`. All claims above are source-verified; none are runtime-probed.
