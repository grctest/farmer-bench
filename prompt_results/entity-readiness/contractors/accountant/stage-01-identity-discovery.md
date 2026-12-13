# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: `request_consultation` is an alias entry, ACT-07).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Id exactly `accountant` | `SPECIALISTS.accountant` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Display name "Accountant" | `label: 'Accountant'` | source-verified: `consultation.ts:61-68` |
| Fee/lag/accuracy/bias/conflict | 20,000c, 5 days, 0.88, 0.02, `conflict: false` | source-verified: `consultation.ts:61-68` |
| `finance` topic routed | `SPECIALIST_TOPICS.accountant = ['finance']` | source-verified: `consultation.ts:158-167` |
| Exposed once as a provider-visible tool | `manage_consultation` primary; `request_consultation` alias; no lawyer/union shadow | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,391-410`; `src/farmbench/tools/registry.ts:1066` |
| Schema admits the accountant id and required args | `specialistId`, `topic`, `brief` (and aliases), action/verb alternatives | source-verified: `tools/registry/consultation.ts:50-140` |
| Fee/lag/topic discoverable before committing | `manage_consultation action=status` lists the catalog | source-verified: `tools/registry/consultation.ts:188-215` |
| Stable across tick/year | id is a catalog constant; the record carries year/day | source-verified: `consultation.ts:35-43,436-450` |

## Notes

- `request_consultation` is a spread alias, not a primary entry (ACT-07).
