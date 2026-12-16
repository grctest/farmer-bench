# Stage 4 - Sale or payment resolution

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/certifications.ts#resolveCertificationSale` | source-verified | pass |
| Reachable | Every crop, livestock and specialty sale path routes through it | source-verified (doc) | pass |
| Executed | `certificationCoversCrop` bounds a definition to its crop ids and `certificationOutletMatches` checks the outlet's declared certification value | source-verified | pass |
| Effective | `certificationPremiumPct` is the best active rate; paid only when `certificationRecordsComplete` passes | source-verified | pass |
| Observable | Sale result carries the applied certification (proration not published everywhere) | source-verified | partial |
| Settled | A suspended claim cannot be paid by switching channel | source-verified | pass |

**Verdict.** Partial: CER-02 (flat premium prorated by enrolled acres/sale units, not published in every sale result) is open.
