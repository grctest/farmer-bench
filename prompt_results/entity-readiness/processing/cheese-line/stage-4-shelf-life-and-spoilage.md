# Stage 4: Shelf life and spoilage

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Night pass, no public action | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (`:1196`) |
| Reachable | Existing finished batches | `:1200` |
| Executed | Ages batches and applies the spoilage share past shelf life | `:1230`, `:1261` |
| Effective | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` haircut plus a cash-neutral write-down | `:294`, `:1230` |
| Observable | Expiry notice per batch and a curing-deadline notice | `:recordNightNotice` |
| Settled | `losses`/`inventory` write-down, no cash mint | `:1230-1261` |
| Repeatable | Already-spoiled batch is not written down twice | `:1192-1195` |

## Trace and notes

- `advanceProcessingNight` is called from the Night labour pass (`lat.md/finance-night.md#Night and work-order wiring`), so spoilage occurs without an agent action.
- Packaging extends shelf life (`PACKAGED_SHELF_LIFE_BONUS_DAYS`, `:1074-1075`).

Findings: none.
