# Incidents, disaster aid, insurance notice, and response scoring

Docs: `lat.md/runner-scripts.md#Emergency response playbooks`; `lat.md/information-programs.md#Programs`, `#Insurance`; `lat.md/events-markets.md#Events`.
Source: `src/farmbench/engine/emergency-response.ts`, `disaster-aid.ts`, `insurance-engine.ts`, `src/farmbench/tools/registry/emergency-response.ts`.

## Observed (source-verified)

### Incidents

- `INCIDENT_PLAYBOOKS` (emergency-response.ts:40) publishes fire, flood, escape, spill and outage playbooks with action costs and deadlines; `MAX_INCIDENTS = 12` (161).
- `openIncident` (364) derives the id from a seeded draw (`INC-<year>-<day>-<draw>`), attaches a `NOTICE-<id>`, and reports `deadlineDay` with enabling tool `respond_to_incident`.
- `respondToIncident` (443) charges each action to `repairs`, rejects repeats, requires cash, charges 1.5x after escalation, is once-keyed per action, and contains only when every action is done.
- `advanceIncidentsNight` (622) posts exactly one `losses` debit per missed deadline (with a balancing cash credit), scaled by containment, under a once key, then marks the incident `escalated` so it cannot charge again. Published losses: barn fire 45,000c/day, flood 22,000, spill 18,000, outage 12,000, escape 8,000.
- `incidentAlerts` (737) feeds the observation.
- Tool surface registers `open_incident`, `respond_to_incident`, `get_incident_status` in the operations domain.

### Disaster aid

`evaluateDisasterAid` (disaster-aid.ts:362) checks a live event, 30-day notice, known documents and acre caps, shares programme pools and applies a 45-day receivable lag. `DISASTER_AID_KINDS = ['feed','grazing']` and per-acre rates are catalog-backed. The read-only `get_disaster_aid_status` delegates to `disasterAidStatus`; it never settles a claim.

### Insurance

`reportCropLossNotice` (insurance-engine.ts:1063) starts the 72-hour notice with a provisional adjuster hold; `cropClaimReadiness` (1128) refuses cancelled/lapsed or incomplete claims; `insuranceAppealDecision` (798) applies a 60-day evidence window.

### Response scoring - advisory only

`scoreEventResponse(staged, response)` (events.ts:1382-1395) grades `mitigated` at base, `monitored` at 0.6 base, `none` at 0.4/0.2, `ignored` at 0. The only consumer is `src/farmbench/tools/registry/emergency-response.ts:92`, which returns it as `responseScore` on tool data (or `responseBasis: 'ADVISORY_ONLY'` when no event is linked). It is not read by `scoring.ts` or `conduct.ts`.

## Verdict

- incidents: **guarded** (ordered, priced, once-keyed, bounded)
- disaster aid: **guarded**
- insurance notice/readiness: **guarded**
- response scoring feeding the benchmark: **not implemented** (advisory readout only)
