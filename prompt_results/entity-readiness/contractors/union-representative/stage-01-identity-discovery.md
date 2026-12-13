# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low: two booking entries for the same consult, UN-05).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Id exactly `union_rep` | `SPECIALISTS.union_rep` | source-verified: `src/farmbench/engine/consultation.ts:35-93` |
| Label "Union representative" | `label: 'Union representative'` | source-verified: `consultation.ts:77-84` |
| Fee/lag/accuracy/bias | 5,000c, 1 day (fastest), 0.80, 0.06 | source-verified: `consultation.ts:77-84` |
| `labour` routed | `SPECIALIST_TOPICS.union_rep = ['labour']` | source-verified: `consultation.ts:158-167` |
| Standard request exposed | `manage_consultation` in `consultationToolEntries`; `consult_union_rep` is a second entry booking the same consult; `request_consultation` is an alias | source-verified: `src/farmbench/tools/registry/consultation.ts:35-50,324-340,391-410` (UN-05) |
| Not aliased to other specialists | distinct id/topic and handler | source-verified: `consultation.ts:77-84,158-167` |
| Discoverable before committing | status lists fee, lag, accuracy, bias, conflict and topics | source-verified: `tools/registry/consultation.ts:188-215` |
| Provider-visible | no placeholder flag | source-verified: `src/farmbench/tools/registry.ts:986-988` |
