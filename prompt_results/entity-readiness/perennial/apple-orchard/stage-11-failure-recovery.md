# Stage 11 - Failure modes and recovery

Verdict: **Partially functional**. Every listed failure is non-destructive and most carry a specific code, but four block tools cannot be addressed through their exported provider schema (H-01), and several refusals omit the reason, next bearing year or enabling tool (L-08, L-09).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | partial | All tools registered once; prune/harvest/remove/record schemas omit `field_id` (H-01). |
| Reachable | pass | Failures are reachable from normal play. |
| Executed | pass | Each rejection returns before mutation; the registry returns the original `state` (`registry/perennial-blocks.ts:234`, `:264-268`, `:326-330`, `:359-371`, `:390`, `:454`). |
| Effective | pass | Rejections do not mint a lot or cash; a failed action leaves inventory, ledger and block unchanged. |
| Observable | partial | Codes are specific for many paths, but `PRECONDITION_FAILED` is reused without a reason in several places and `SALE_REQUIRES_LIEN_RELEASE` from `sell_perennial_fruit` has no enabling tool (L-08, L-09). |
| Settled | pass | No ledger entry or inventory item is created on a rejected action. |
| Repeatable | pass | Retry after the blocking condition is removed works (window opens, cash restored, lien released, year advances). |

## Failure matrix

| Failure | Code | Specificity | Recovery | Evidence |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | specific | pass a real field | `perennial-blocks.ts:408`, `:521`, `:576`, `:975`, `:1345` |
| Existing block on field | `PRECONDITION_FAILED` | vague (no reason/enabling) | remove the block | `:413-415` (L-08) |
| Same-year re-establish after harvest/removal | `PRECONDITION_FAILED` | vague | wait for the next crop year | `:419-424` (L-08) |
| Field occupied (stand/pond/enterprise/energy) | `FIELD_OCCUPIED` | specific | clear the use | `:425-435` |
| Insufficient cash | `INSUFFICIENT_FUNDS` | specific | earn or borrow cash | `:437-439`, `:541-543`, `:593-595` |
| Prune/thin outside window | `PRECONDITION_FAILED` + `careWindowData` (`expectedWindow`, `windowOpen`, `nextOpenDay`) | code vague, data actionable | wait for the window | `:525-527`, `:583-585`; `registry/perennial-blocks.ts:110-134`, `:264-268`, `:326-330` |
| Repeated work in one season/year | `PRECONDITION_FAILED` + window data | code vague, data actionable | wait for the next season | `:534-536`, `:586-588` |
| Harvest while juvenile | `NOT_BEARING` | code specific, no next bearing year/enabling tool | wait for bearing age | `:986-993` (L-08) |
| Double harvest | `ALREADY_HARVESTED` | specific | none needed | `:983-985`, `:996-1005` |
| Duplicate lot id | `DUPLICATE_LOT` -> registry `PRECONDITION_FAILED` with `reason: DUPLICATE_LOT` | specific | none needed | `:1006-1009`; `registry/perennial-blocks.ts:361-369` |
| Low grade | harvest succeeds as `sample`; sale returns `QUALITY_REFUSED` | specific | paid disposal (`disposePerennialFruitLot`) | `perennial-blocks.ts:1023-1030`, `:1186-1191`, `:1267-1328` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | specific but no enabling tool at the sale tool | release/pay off the lien | `:1192-1195`; `registry/perennial-blocks.ts:390` (L-09) |
| Lien-blocked removal | `SALE_REQUIRES_LIEN_RELEASE` + `reason`, `enablingTool: pay_off_lien` | specific | pay off the lien | `:1365-1382` |
| Stale/missing structure | `UNKNOWN_STRUCTURE` + `fieldId`, `structureId` | specific | restore or replant | `:1352-1364` |

## Findings

- **H-01** (High): provider schema gaps for prune/harvest/remove/record.
- **L-08** (Low): vague rejections (`NOT_BEARING`, `PRECONDITION_FAILED` for existing block / same-year re-establish).
- **L-09** (Low): sale lien refusal drops the enabling tool.

## Not verified

- Any runtime rejection envelope: **runtime not re-probed**.
