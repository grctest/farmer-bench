# Stage 4 - Sale or payment resolution

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `resolveCertificationSale` | source-verified | pass |
| Reachable | Only outlets with `requires_certification` pay | committed-artifact | pass |
| Executed | Outlet matching | source-verified | pass |
| Effective | 12% premium only with complete records | source-verified | pass |
| Observable | Applied certification in result | source-verified | partial |
| Settled | Non-restricted outlet pays none | source-verified | pass |

**Verdict.** Partial: CER-12 - the outlet resolver receives a boolean rather than the catalog certification id, so a second certification on the same outlet cannot be distinguished (see findings).
