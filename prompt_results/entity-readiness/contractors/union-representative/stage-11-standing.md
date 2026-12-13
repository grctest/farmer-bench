# Stage 11 - Standing and reputation

Verdict: **Fully functional** as a standing-neutral specialist (UN-04 flags it explicitly).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Does the rep move standing? | **no**: `COUNTERPARTY` has no `unionRep`/`union_rep` key; the consult path adjusts only vet, agronomist/cropConsultant and nutritionist | source-verified: `src/farmbench/engine/reputation.ts:18-41`; `src/farmbench/engine/consultation.ts:477-508,697-720,1490-1510` |
| Bands silently moved? | no: nothing is read or written | source-verified: `reputation.ts:144-160` |
| Claimed effect with a live caller? | none is claimed and none exists | source-verified: grep of `COUNTERPARTY.union` returns nothing |
