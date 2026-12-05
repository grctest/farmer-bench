# 74 Stage 1 — Orientation

Verdict: **Partially functional** (source-verified). Premises, history, certificates and disease standstill are visible; arrival standstill is visible in observation alerts but the dedicated status read says inactive (MV-03), and the movements read returns full history despite paging (MV-06).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `get_observation` | `observe.ts:314`, `*` | `buildObservation` | none | n/a | herd projections incl. arrival standstill + withdrawal (group) | `herdDecisionProjection.standstill` + biosecurity alert | n/a | `engine/observe-alerts.ts:2823-2834,3146-3149` | Arrival clock visible here only |
| `get_herd_status` | `foundation.ts:135`, `*` | `herdStatus` | none | n/a | `premisesId` (default), `movements` count, `certifications[]`, `standstill: standstillStatus(herd)` | status payload | n/a | `tools/registry/foundation.ts:395-436` | MV-03: standstill field disease-only |
| `get_livestock_movements {herdId?,cursor?,limit?}` | `foundation.ts:143` | foundation invoke | none | n/a | `movementReport` + `movementPage(1..200)` | **full `movements` array plus page** | n/a | `foundation.ts:1052-1075`; `livestock-movements.ts:392-411,777-793` | MV-06 |
| `manage_livestock action=standstill_status {herdId}` | `livestock.ts:82-96` `M/A/E` | `standstillFollowup` | none | Night disease aging is separate (`advanceHerdDisease` night-only) | `standstillStatus` disease-only | `{active,pathogen,daysRemaining,...}` | none | `registry-livestock-followups.ts:503-516`; `livestock-reportable.ts:285-309` | **MV-03** |
| `get_chain_audit` | `foundation.ts:167` | returns `chainAuditReport(state)` verbatim | none | n/a | chain records only, never `herd.movements` | audit rows/summary/traceable | n/a | `foundation.ts:1093-1095`; `chain-audit.ts:37-87` | MV-02 |

Trace: registry/availability as in prompt 73 stage 1 (`registry.ts:584-764`). Movement history itself is append-only in `herd.movements` with ids from a retained-row high-water mark (`livestock-movements.ts:64-72,124-193`) — see stage 2 for the cap defect that makes this orientation read unreachable once a herd exceeds the cap (invariant throws before a later read in a tick-validated run, source-derived).
