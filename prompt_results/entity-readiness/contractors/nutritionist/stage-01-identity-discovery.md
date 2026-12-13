# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: `request_consultation` is an alias entry, NUT-07).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Id exactly `nutritionist` | `SPECIALISTS.nutritionist` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Display name "Nutritionist" | `label: 'Nutritionist'` | source-verified: `consultation.ts:52-60` |
| Fee/lag/accuracy/bias/conflict | 12,000c, 2 days, 0.82, 0.10, `conflict: true` | source-verified: `consultation.ts:52-60` |
| `nutrition` topic routed | `SPECIALIST_TOPICS.nutritionist = ['nutrition']` | source-verified: `consultation.ts:158-167` |
| Out-of-scope rejected | `VALIDATION_ERROR` with `field: 'topic'` | source-verified: `consultation.ts:324-334` |
| Tool exposed once | `manage_consultation` primary, `request_consultation` alias | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,391-410`; `src/farmbench/tools/registry.ts:1066` |
| Schema complete | specialist/topic/brief/requestKey/id/secondId aliases | source-verified: `tools/registry/consultation.ts:50-140` |
| Provider-visible, phase M/A/E | no placeholder; M/A/E | source-verified: `src/farmbench/tools/registry.ts:986-988`; `tools/registry/consultation.ts:39-48` |

## Notes

- `manage_consultation action=status` publishes the specialist catalog (fee, lag, accuracy, bias, conflict, topics), so the nutritionist is discoverable before payment (`tools/registry/consultation.ts:188-215`).
