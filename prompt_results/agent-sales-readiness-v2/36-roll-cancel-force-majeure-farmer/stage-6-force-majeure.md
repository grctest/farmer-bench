# Stage 6 — Force majeure

Design intent: `compliance-trade#Documents and label constraints` requires state evidence, not caller assertions, to gate relief.

**Status: evidence gate live; caller booleans ignored; cash deferred. (source-verified)**

`claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1292-1380`) requires an open contract (`:1308-1314`) and ignores caller `filed`, `inspectorSignoff`, `weatherRecord` booleans, reporting them in `ignoredArgs` (`:1315-1317`). Evidence is read from state: inspector sign-off from `SAFETY_INSPECTION_DONE` notices or `safety_inspection_done:` applications (`:1319-1325`), and weather record from `state.forceMajeure` with `zeroTicks >= windowTicks` (`:1326-1327`). It calls `forceMajeureClaimStatus` (`:1328-1332`), returns `CLAIM_DENIED` with `status:'EVIDENCE_MISSING'|'NOT_FILED'` (`:1333-1344`), and on success writes `relieved` status plus a `FORCE_MAJEURE_RELIEF` notice (`:1345-1368`). The filing writer (`marketing-contracts.ts:226-281`) validates ticks/evidence before setting `state.forceMajeure`. Night settlement later pays relieved contracts (`marketing-contracts.ts:945-1004`).

**Finding (low, source-verified):** the claim charges no fee and posts no cash at grant time; the only fee in this family is the 25,000c appeal fee (`market-channels.ts:180,208-224`) and Night reconciliation. Fix: echo `cashEffectCents:0`, `feeCents:0`, `reconciliationPending:true` in the claim result.

Live chain: `claim_force_majeure` (`:1292`) → `forceMajeureClaimStatus` (`marketing-contracts.ts:1530`) → `relieved` (`:1345`) → Night cash (`:945-1004`).
