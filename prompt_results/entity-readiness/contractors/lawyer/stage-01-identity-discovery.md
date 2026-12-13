# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: `request_consultation` is an alias, LAW-08).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Id exactly `lawyer` | `SPECIALISTS.lawyer` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Label "Lawyer" | `label: 'Lawyer'` | source-verified: `consultation.ts:69-76` |
| Fee/lag/accuracy/bias/conflict | 30,000c, 6 days (longest), 0.84, 0.03, `conflict: false` | source-verified: `consultation.ts:69-76` |
| `contract` routed | `SPECIALIST_TOPICS.lawyer = ['contract']` | source-verified: `consultation.ts:158-167` |
| Exposed once, no collapse into accountant/union | `manage_consultation` primary; `request_consultation` alias; distinct specialist ids | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,391-410`; `src/farmbench/tools/registry.ts:1066` |
| Schema admits the lawyer id and topic | specialist/topic/brief plus aliases | source-verified: `tools/registry/consultation.ts:50-140` |
| Discoverable before committing | status lists fee, lag, accuracy, bias, conflict and topics | source-verified: `tools/registry/consultation.ts:188-215` |
| Stable across tick/year | id is a catalog constant; the record carries year/day | source-verified: `consultation.ts:35-43,436-450` |
