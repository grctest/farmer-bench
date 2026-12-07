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
