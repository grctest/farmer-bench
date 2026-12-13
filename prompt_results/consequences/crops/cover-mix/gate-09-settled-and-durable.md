# Gate 9 — Settled and durable (cover mix)

Verdict: **Partial** (source-verified).

- Seed cost posts once per `plant_intercrop` through `pay(...,'seed')` (`intercropping.ts:201-207`); grazing labour through `pay(...,'labor')` (`:410-416`).
- The service credit posts once per field-year: the writer checks the `(cover_mix, yearIndex)` `fieldHistory` row before posting and stamps `serviceCreditPostedYearIndex` after (`crop-operations.ts:1490-1553`); the reader dedupes by memo key (`scoring.ts:1187`).
- N, residue and weed suppression are written to the field in the same immutable update as the ledger entry, so replay of the completion would see the history watermark and not re-post.

Gaps:

- The intercrop termination path posts **no** settlement line and no service credit; its N credit is not represented in the ledger at all, so a farm mixing whole-field and intercrop terminations cannot reconcile the two N credits from the ledger.
- `terminateIntercrop` returns `costCents: 0`, so termination labour is unpriced on that path while the whole-field path charges machine/labour hours.
- Because the credit is a memo-key dedupe rather than a state watermark on the reader side, a memo with a different `year` string for the same field-year could double count in `soilServiceCreditCents`; the writer uses `completedClock.yearIndex` consistently, so this is a defence-in-depth gap rather than a demonstrated double post.

Exact source symbols: `applyCoverTermination`, `soilServiceCreditCents`, `postLedgerEntry`, `terminateIntercrop`.
Evidence class: source-verified.
