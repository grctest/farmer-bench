# Stage 3 - Annual care

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `prune_perennial_block`, `thin_perennial_fruit`
(`src/farmbench/tools/registry/perennial-blocks.ts:238-333`). Engine:
`#pruneBlock` (513-564), `#thinFruit` (567-610), `#applyBlockWork` (612-646).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each, phase `M/A/E`; thin has a closed schema requiring `cropLoadPct` and `fieldId`/`field_id` | tools `241-308` | source-verified |
| Reachable | Pass | block required (`NO_PERENNIAL_BLOCK`); unknown crop `UNKNOWN_PRODUCT` | `perennial-blocks.ts:521-524,576-579` | source-verified |
| Reachable | Pass | wrap-around dormant window (e.g. apple 350-70) evaluated inclusively; thin window (e.g. 100-160) separately | `perennial-blocks.ts:355-358,525-527,583-585` | source-verified |
| Reachable | Pass | once per care season: prune keys on the season start year (wrap-aware), thin on the calendar year; duplicate returns `PRECONDITION_FAILED` before cash | `perennial-blocks.ts:528-536,586-588`; `#careSeasonStartYear` (367-375); `#lastPruneSeasonStartYear` (377-396) | source-verified |
| Reachable | Pass | cash gate for `acres x cost/acre` (`INSUFFICIENT_FUNDS`) | `perennial-blocks.ts:537-543,589-595` | source-verified |
| Executed | Pass | owner-hour capacity gate before the action and one charge after success (`OWNER_HOURS_EXCEEDED` with `end_day`) | tools `43-90`; `PERENNIAL_OWNER_HOURS` (34-38) | source-verified |
| Effective | Pass | prune stamps year/day/season start and clears persisted frost injury (paid recovery) | `perennial-blocks.ts:544-563` | source-verified |
| Effective | Pass | thin sets `cropLoadPct` (0..100 validated, rounded) and stamps the year/day | `perennial-blocks.ts:580-608` | source-verified |
| Effective | Partial | a missed prune multiplies quality by 0.85; a crop load above target is penalized up to 25%. A crop load **below** target has no effect, so thinning is only a penalty-avoidance lever (PB-01) | `perennial-blocks.ts:1487-1491`; `harvestBlock` 1014-1022 | source-verified |
| Settled | Pass | one `labor` debit / `cash` credit posting per successful pass | `perennial-blocks.ts:625-632` | source-verified |
| Observable | Pass | overdue prune/thin alerts carry window, lateness, severity, next open day/year and enabling tool | `perennial-blocks.ts:1679-1718` | source-verified |
| Recoverable | Pass | a retry after a refusal (wrong window, already done, no cash) never double charges | `perennial-blocks.ts:525-543,583-595` | source-verified |

## Notes

- Wrap-around seasons are handled with a season-start-year identity rather than
  a naive day comparison, so a January prune and a December prune of the same
  dormancy are distinguished.
- No care action was executed.
