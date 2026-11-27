# Stage 6 — Force majeure

**Status: evidence gate is live and caller booleans are ignored.**

`claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1289-1380`) requires an open contract (`:1308-1314`) and explicitly ignores caller `filed`, `inspectorSignoff`, `weatherRecord` booleans, reporting them in `ignoredArgs` (`:1315-1317`). Evidence is read from state: an inspector sign-off from `SAFETY_INSPECTION_DONE` notices or `safety_inspection_done:` applications (`:1319-1325`), and a weather record from `state.forceMajeure` with `zeroTicks >= windowTicks` (`:1326-1327`). It calls `forceMajeureClaimStatus` (`:1328-1332`), returns `CLAIM_DENIED` with `status:'EVIDENCE_MISSING'|'NOT_FILED'` on failure (`:1333-1344`), and on success writes an excused `relieved` status plus `FORCE_MAJEURE_RELIEF` notice (`:1345-1368`).

The filing writer `fileForceMajeureRecord` (`marketing-contracts.ts:226-281`) validates zero-trafficability ticks and evidence before setting `state.forceMajeure`, so a caller cannot self-declare a valid claim.

Night settlement later pays relieved contracts: `settleDueForwardContracts` (`marketing-contracts.ts:945-1004`) posts `forceMajeureReconciliationCents` as a `marketing` debit / `cash` credit and emits `FORCE_MAJEURE_RECONCILIATION`.

**Finding (low, source-verified):** the claim tool itself charges no fee and posts no cash at grant time; the only fee in this family is the 25,000c appeal fee (`tools/registry/market-channels.ts:180,208-224`) and the Night reconciliation. An agent measuring "does the claim pay a published fee?" will see no immediate cash delta. Fix: echo `cashEffectCents:0`, `feeCents:0`, `reconciliationPending:true` in the claim result so the deferred cash effect is explicit.

Live-caller chain: `claim_force_majeure` (`:1292`) → `forceMajeureClaimStatus` (`marketing-contracts.ts:1530`) → `status:'relieved'` (`:1345`) → Night cash (`:945-1004`). Source-verified, not runtime-probed.
