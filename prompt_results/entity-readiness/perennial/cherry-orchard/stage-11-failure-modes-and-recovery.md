# Stage 11 — Failure modes and recovery

**Stage verdict:** mostly recoverable and non-destructive (source-verified).
Two Low drifts: the empty-field precondition omits an active intercrop (CH-07)
and the frost gate can shadow `NOT_BEARING` with no override path (CH-14).

Every listed rejection returns the original `state` (or a result carrying no
state mutation); none mints a lot, structure or cash.

| # | Scenario | Rejection | Specific? | Recoverable? | Mint? | Evidence |
|---|---|---|---|---|---|---|
| 1 | Establish on a field with a crop/pond/enterprise/energy use | `FIELD_OCCUPIED` | yes | pick empty field | no | source-verified |
| 1b | Establish on a field with an **active intercrop** | **accepted** (gap) | no — CH-07 | n/a | no | source-verified |
| 2 | Establish with cash < `acres × 2M × factor` | `INSUFFICIENT_FUNDS` | yes | raise cash or use smaller block | no | source-verified |
| 3 | Prune outside day 355–65 | `PRECONDITION_FAILED` + `expectedWindow` / `windowOpen` | yes | wait for `nextOpenDay` | no | source-verified |
| 3b | Thin outside day 105–165 | `PRECONDITION_FAILED` + window data | yes | wait for 105 | no | source-verified |
| 4 | Second prune in the same dormant season | `PRECONDITION_FAILED` | yes | wait for next season | no | source-verified |
| 4b | Second thin in the same crop year | `PRECONDITION_FAILED` | yes | next year | no | source-verified |
| 5 | Harvest a juvenile cherry block | `NOT_BEARING` (age 1 < 5) | yes | advance to year index 4 | no | source-verified |
| 5b | Harvest twice in one year | `ALREADY_HARVESTED` / `PRECONDITION_FAILED` (`DUPLICATE_LOT`) | yes | wait for next year | no | source-verified |
| 6 | Harvest yields a low factor → `sample` grade | harvest succeeds at 0.65 factor; sale returns `QUALITY_REFUSED` | yes | prune/injury recovery next year; paid disposal for this lot | no mint | source-verified |
| 7 | Sell or remove a pledged lot/structure | `SALE_REQUIRES_LIEN_RELEASE` (selling) / same + `pay_off_lien` (removal) | yes | `pay_off_lien` then `release_lien` | no | source-verified |
| 8 | Removal when the `PERENNIAL-*` structure is missing | `UNKNOWN_STRUCTURE` | yes | repair state / never post zero | no | source-verified |
| 8b | Second removal after the first | `NO_PERENNIAL_BLOCK` | yes | nothing further | no | source-verified |
| 9 | Repeated `establish_perennial_block` on an existing block | `PRECONDITION_FAILED` | yes | remove first | no | source-verified |
| 10 | Bad `cropLoadPct` (NaN/negative/>100) | `VALIDATION_ERROR` in engine; `PRECONDITION_FAILED` for non-finite wrapper | partially — CH-08 | supply 0..100 | no | source-verified |

## Notes

- The harvest handler runs `frostHarvestGateForField` **before** `harvestBlock`.
  On a cold forecast a juvenile block returns `FROST_BEFORE_COMPLETION` rather
  than `NOT_BEARING`, and the handler forwards no caller override, so the detail
  path has no override (CH-14). This is a rejection-order/friction issue, not a
  state risk: no lot is created and the next warm day returns `NOT_BEARING`.
- Owner-hour gate returns `OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'`
  when the `wellbeing` seam exists.
- `establish_perennial_block` re-establishment is also refused in the year of a
  removal or a harvest (`lastPerennialRemovalYearIndex` /
  `lastPerennialHarvestYearIndex`).
