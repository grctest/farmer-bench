# Stage 11 - Failure modes and recovery

Verdict: **Partially functional**. Failures are non-destructive and mostly specific, but four block tools cannot be addressed through the exported provider schema (H-01) and several refusals omit reason, next bearing year or enabling tool (L-08, L-09).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | partial | All tools registered once; prune/harvest/remove/record schemas omit `field_id` (H-01). |
| Reachable | pass | Failures occur in normal play. |
| Executed | pass | Rejections precede mutation; original state returned (`registry/perennial-blocks.ts:234`, `:264-268`, `:326-330`, `:359-371`, `:390`, `:454`). |
| Effective | pass | No lot or cash on failure; a rejected harvest does not write the yield history or the field harvest mark (both happen after every check, `perennial-blocks.ts:1006-1094`). |
| Observable | partial | Some bare `PRECONDITION_FAILED`/`NOT_BEARING`; sale lien refusal lacks enabling tool (L-08, L-09). |
| Settled | pass | No ledger/inventory change on rejection. |
| Repeatable | pass | Retry after removing the blocker works. |

## Failure matrix

| Failure | Code | Specificity | Recovery | Evidence |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | specific | real field | `perennial-blocks.ts:408`, `:521`, `:576`, `:975`, `:1345` |
| Existing block | `PRECONDITION_FAILED` | vague | remove block | `:413-415` (L-08) |
| Same-year re-establish | `PRECONDITION_FAILED` | vague | next year | `:419-424` (L-08) |
| Field occupied | `FIELD_OCCUPIED` | specific | clear use | `:425-435` |
| Insufficient cash | `INSUFFICIENT_FUNDS` | specific | earn/borrow | `:437-439`, `:541-543`, `:593-595` |
| Out-of-window prune/thin | `PRECONDITION_FAILED` + window data | code vague, data actionable | wait | `:525-527`, `:583-585`; `registry/perennial-blocks.ts:110-134` |
| Repeat work | `PRECONDITION_FAILED` + window data | code vague, data actionable | next season | `:534-536`, `:586-588` |
| Same-day harvest | `NOT_BEARING` | no reason/tool | next day | `:988-993` (L-08) |
| Double harvest | `ALREADY_HARVESTED` | specific | none | `:983-985`, `:996-1005` |
| Duplicate lot | `DUPLICATE_LOT` -> `PRECONDITION_FAILED` + reason | specific | none | `:1006-1009`; `registry/perennial-blocks.ts:361-369` |
| Low grade | harvest `sample`; sale `QUALITY_REFUSED` | specific | paid disposal | `perennial-blocks.ts:1023-1030`, `:1186-1191`, `:1267-1328` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | no enabling tool | release/pay off | `:1192-1195`; `registry/perennial-blocks.ts:390` (L-09) |
| Lien-blocked removal | `SALE_REQUIRES_LIEN_RELEASE` + reason + `pay_off_lien` | specific | pay off | `:1365-1382` |
| Stale structure | `UNKNOWN_STRUCTURE` + ids | specific | restore/replant | `:1352-1364` |

## Findings

- **H-01** (High), **L-08** (Low), **L-09** (Low).

## Not verified

- Runtime rejection envelopes: **runtime not re-probed**.
