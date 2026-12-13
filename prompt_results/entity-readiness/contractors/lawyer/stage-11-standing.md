# Stage 11 - Standing and reputation

Verdict: **Fully functional** as a standing-neutral specialist (LAW-06 flags it explicitly).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Does the lawyer move standing? | **no**: `COUNTERPARTY` has no `lawyer` key; the consult path adjusts only vet, agronomist/cropConsultant and nutritionist | source-verified: `src/farmbench/engine/reputation.ts:18-41`; `src/farmbench/engine/consultation.ts:477-508,697-720,1490-1510` |
| Documented as no-conflict | yes (`conflict: false`) | source-verified: `consultation.ts:69-76` |
| Bands silently moved? | no: no counterparty is read or written | source-verified: `reputation.ts:144-160` |
| Claimed effect with a live caller? | none is claimed and none exists | source-verified: grep of `COUNTERPARTY.lawyer` returns nothing |
