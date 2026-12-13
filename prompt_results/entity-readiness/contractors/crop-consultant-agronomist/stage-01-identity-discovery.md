# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: `request_consultation` is an alias entry, AGR-07).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Id exactly `agronomist` | `SPECIALISTS.agronomist`; `SpecialistId = keyof typeof SPECIALISTS` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Display name | `label: 'Crop consultant'` | source-verified: `consultation.ts:44-51` |
| Fee/lag/accuracy/bias/conflict | 15,000c, 3 days, 0.86, 0.12, `conflict: true` | source-verified: `consultation.ts:44-51` |
| `crop` topic routed to agronomist | `SPECIALIST_TOPICS.agronomist = ['crop']` | source-verified: `consultation.ts:158-167` |
| Out-of-scope rejected | `VALIDATION_ERROR` with `field: 'topic'` | source-verified: `consultation.ts:324-334` |
| Tool exposed once | `manage_consultation` primary; `request_consultation` alias | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,391-410`; `src/farmbench/tools/registry.ts:1066` |
| Schema complete | `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key`, `id`/`requestId`, `secondId` | source-verified: `tools/registry/consultation.ts:50-140` |
| Provider-visible | no placeholder; exported via `exportToolSchemas` | source-verified: `src/farmbench/tools/registry.ts:986-988` |
| Phase | M/A/E | source-verified: `tools/registry/consultation.ts:39-48` |

## Notes

- `manage_consultation action=status` lists the specialist catalog (fee, lag, accuracy, bias, conflict, topics) so discovery precedes payment (`tools/registry/consultation.ts:188-215`).
