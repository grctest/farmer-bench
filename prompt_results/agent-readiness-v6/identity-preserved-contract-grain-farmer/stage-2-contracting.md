# Stage 2 - Contracting

Signing a specialty programme contract and filing its required documents, kept separate from the forward-contract family. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `sign_specialty_contract` (order 31.5) and `file_specialty_document` (31.6) registered once; `sign_marketing_contract` is a separate markets entry | `src/farmbench/tools/registry/markets-specialty.ts:372,560`; `src/farmbench/tools/registry/markets.ts:425` | source-verified | Pass |
| Reachable | Unknown programme returns `UNKNOWN_PROGRAMME` with `get_specialty_terms` as enabling tool; a caller programme id that contradicts a persisted state identity is echoed in `ignoredArgs` | `markets-specialty.ts:393-412,545-551` | source-verified | Pass |
| Delivery slot/day | Slot must match `^[A-Za-z0-9_-]{1,32}$` and, when the programme publishes slots, be one of them; delivery day must be 1..365 (default from terms), with year rollover when the day has passed | `markets-specialty.ts:414-467` | source-verified | Pass |
| Duplicate signing | Re-signing the same programme returns the existing signed contract with `alreadySigned: true` and no second record; the contract collection is capped (`RECORD_CAP_EXCEEDED`) | `markets-specialty.ts:468-490` | source-verified | Pass |
| Contract record | Persists id `SPEC-<year>-<day>-<programme>-<n>`, premium, tolerance, unit, documents, settled lot ids, optional committed quantity and recurring flag; schedules `SPEC-DELIVERY-<id>` | `markets-specialty.ts:492-536` | source-verified | Pass |
| Documents | `file_specialty_document` requires a signed contract, accepts only ids in the programme's published document list (else `VALIDATION_ERROR` listing accepted ids), and is idempotent for duplicates | `markets-specialty.ts:565-618` | source-verified | Pass |
| Missing-document recovery | Settlement against a contract with missing documents returns `MISSING_DOCUMENT` with the missing list and `file_specialty_document` as enabling tool | `markets-specialty.ts:1022-1038` | source-verified | Pass |
| Visibility | `get_specialty_terms` and observation-shaped contract reads expose the signed contract; delivery appears in `namedDeadlines` | `markets-specialty.ts:765`; `src/farmbench/engine/observe-alerts.ts:577-593` | source-verified | Pass |
| Rejections | Non-destructive codes (`UNKNOWN_PROGRAMME`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`) with unchanged state | `markets-specialty.ts:397-490` | source-verified | Pass |

## Notes

- The specialty family is distinct from forwards: identity gates are programme-based, while forwards use `sign_marketing_contract`/`settleDueForwardContracts` (source-verified).
- Duplicate signing is idempotent by programme, not by caller-supplied id (source-verified).
