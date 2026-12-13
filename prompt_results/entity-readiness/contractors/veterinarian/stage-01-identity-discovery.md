# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: `request_consultation` is an alias entry, VET-06).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Specialist id exactly `vet` | key of `SPECIALISTS`; `SpecialistId = keyof typeof SPECIALISTS`; `isSpecialistId` uses `Object.hasOwn` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Display name "Veterinarian" | `SPECIALISTS.vet.label` | source-verified: `consultation.ts:36-43` |
| Fee / lag / accuracy / bias / conflict | 25,000c, 2 days, 0.90, 0.04, false | source-verified: `consultation.ts:36-43` |
| `health` topic routed to vet | `SPECIALIST_TOPICS.vet = ['health']`; `CONSULT_TOPICS` includes `health` | source-verified: `consultation.ts:142-167` |
| Out-of-scope topic rejected | `VALIDATION_ERROR` with `field: 'topic'`, `reason: 'topic outside specialist scope'` | source-verified: `consultation.ts:324-334` |
| Tool exposed once | `manage_consultation` in `consultationToolEntries`; `consult_union_rep` is a separate labour tool; `request_consultation` is a spread alias of the canonical tool | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,324-340,391-410`; `src/farmbench/tools/registry.ts:1066` |
| Alias is not in the primary entry list | `request_consultation` lives in `consultationAliasToolEntries`, not `consultationToolEntries` | source-verified: `tools/registry/consultation.ts:391-410` (VET-06) |
| Schema admits specialist choice, brief, topic | properties incl. `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key`, plus `anyOf` requirements for request actions | source-verified: `tools/registry/consultation.ts:50-140` |
| Provider-visible | no `placeholder` flag; included through `TOOL_REGISTRY`/`providerVisibleTools` | source-verified: `src/farmbench/tools/registry.ts:1055-1075` |
| Phase | `manage_consultation` runs in M/A/E | source-verified: `tools/registry/consultation.ts:39-48` |

## Notes

- The specialist catalog is also published in `manage_consultation action=status` (fee, lag, accuracy, bias, conflict and topics per specialist), so the agent can discover the vet before paying (`tools/registry/consultation.ts:188-210`).
- `request_consultation` shares the canonical schema; no argument is lost through the alias.
