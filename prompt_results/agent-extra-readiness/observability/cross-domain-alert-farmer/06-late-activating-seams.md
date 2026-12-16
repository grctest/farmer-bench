# Stage 6 - Late-activating seams

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Alerts are rebuilt from the current state on every observation, so a domain that activates late (apiary, aquaculture, manure, machinery, storage) contributes its alerts as soon as its seam exists - there is no session-time snapshot.
- `domainObservationAlerts(state, options.seed)` is part of the merge
  (observe.ts:4681), and zone alerts come from `buildZoneAlerts` over current
  zones/herds (zone-observability.ts:547-...; realism/zone-observation.ts:36-52).
- Enabling tools are validated against the live registry, so a late domain's alert cannot name a tool that is not yet available if the registry gates it (observe-alerts.ts:4687-4706 re-export; enabling-tool-integrity).

## What is broken or missing

- A late-domain critical alert is downgraded to `high` (zone mapping) and ties with routine high alerts by id (stage 4), so it can be pushed below the fold - the persona's exact worry.
- The prompt's 200-name tool slice and 8-critical floor are not keyed to "late domain", so a late critical alert's enabling tool competes with all others (prompt.ts:321-370, 378-479).
- There is no test that activates a domain mid-run and asserts its critical alert is retained.

## Fix

- Preserve `critical` end-to-end, sort by severity then deadline, and add a fixed-seed test that opens a late domain, emits a critical alert and asserts it survives both the observation merge and the prompt trim.
