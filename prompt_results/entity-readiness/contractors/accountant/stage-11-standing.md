# Stage 11 - Standing and reputation

Verdict: **Fully functional** as a standing-neutral specialist (ACT-05 flags the absence explicitly).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Does the accountant move standing? | **no**: `COUNTERPARTY` has no `accountant` key, and the consult path adjusts standing only for vet, agronomist/cropConsultant and nutritionist | source-verified: `src/farmbench/engine/reputation.ts:18-41`; `src/farmbench/engine/consultation.ts:477-508,697-720,1490-1510` |
| Is that documented? | the specialist is no-conflict; the prompt asks to flag standing neutrality | source-verified: `consultation.ts:61-68` (ACT-05) |
| Are bands silently affected? | no: no counterparty is read or written for the accountant | source-verified: `reputation.ts:144-160` |
| Any claimed reputation effect with a live caller? | none is claimed; there is no caller | source-verified: grep of `COUNTERPARTY.accountant` returns nothing |

## Notes

- Standing neutrality is consistent with a no-conflict advisor who neither buys nor sells the farm's products, but it means a trusted accountant relationship cannot be earned or damaged in the model.
