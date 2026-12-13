# Stage 7 - Profit and repeatability

Can multiple documented moves and legal sales complete within 365 days, and does bounded history not erase the certificate needed by a later sale?

Evidence class: **source-verified mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified mechanics

| Question | Answer | Exact symbol |
| --- | --- | --- |
| Does the certificate survive trimming? | Yes: `purchaseOnFile` persists the earliest purchase date/certificate; `certificateForHerd` falls back to it when no purchase row remains | `src/farmbench/engine/livestock-movements.ts#certificateForHerd`, `#appendHerdMovement` |
| Is the movement history bounded? | Yes, 256 rows with pagination - but the pinning can exceed it (F1) | `#HERD_MOVEMENT_CAP`, `#movementPage`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` |
| Are moves repeatable? | Yes: each permit appends a row with a high-water certificate id; head is not moved by a permit, so sales remain the head authority | `#issueMovementCertificate` |
| Is a sale blocked until documented? | Yes: `CERTIFICATE_REQUIRED` when a purchase is on file without a certificate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Does paperwork change economics? | Indirectly: it unblocks sales; the permit itself has no fee | - |
| Does verification prove the paperwork? | No: stored flags/work orders only (F3) | `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` |

## Assessment

The technical loop is supported and repeatable in source. The economic ceiling is set by how many head can be sold, and a 365-day run could hit the F1 invariant crash after enough movements on a purchased herd. No profitability conclusion follows from source; a fixed-seed 365-day `realism_v1` run with `individual` detail would be required.
