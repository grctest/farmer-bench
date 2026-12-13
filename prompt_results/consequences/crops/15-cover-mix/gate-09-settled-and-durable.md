# Gate 9 — Settled and durable

**Verdict: Met on the whole-field path; gap on the intercrop path.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Cover termination work order; `terminate_intercrop`; replay of the same order |
| Handler | `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`), `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) |
| Ledger settlement | One balanced posting: `cash` debit / `other_income` credit of `5000 × acres`, memo `cover_mix soil service credit: <fieldId> year <yearIndex>` |
| Duplicate-completion guard | `coverCreditAlreadyPosted = hasHistoryRecordForCropYear(fieldHistory, 'cover_mix', yearIndex)` before the post; `withFieldHistoryOncePerCropYear` writes the row. Replay sees the row and posts nothing |
| Reader dedupe | `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts`) keeps the first posting per memo key, so even a replayed ledger cannot double count in the score |
| N/weed posting | Applied once per termination completion; a replayed order re-applies N only if the stand is still present, which the first completion removed |
| NAV | `computeNav`/`scoreFarmRun` read cash and inventory; the service credit raises cash and `serviceCreditCents` in the score |
| Intercrop gap | `terminateIntercrop` books no ledger entry and no history row; there is no per-field-year watermark, so repeated cycles are not deduped (CM-02) |
| Exact source symbol | `postLedgerEntry`, `SOIL_SERVICE_CREDIT_MEMO`, `soilServiceCreditCents` |
| Evidence class | source-verified |

The whole-field settlement is durable and replay-safe. The intercrop seam lacks both settlement and a watermark.
