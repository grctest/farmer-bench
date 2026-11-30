# Findings and fixes — the incident-command responder farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **None.** No prior v6 folder existed; no claim was removed as resolved.

## Still open

**None remain.** No findings remain. Every named symbol has a live caller in current source — `INCIDENT_PLAYBOOKS` and `respondToIncident` (`engine/emergency-response.ts` ← `tools/registry/emergency-response.ts`), `incidentContainmentRate` (same path), `emergencyResponseToolEntries` (`tools/registry.ts`), and `scoreEventResponse` (`engine/events.ts` ← `tools/registry/emergency-response.ts`). The documented advisory-only nature of the response score is disclosed by the tool result. The dated "none reproduced" status is confirmed against current source.

