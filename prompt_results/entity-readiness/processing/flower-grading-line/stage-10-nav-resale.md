# Stage 10 — NAV and resale

Verifies line and finished lots count once in NAV with no double count.

| Claim | Evidence | Class |
|---|---|---|
| Line counted once | `buildPostharvestLine`/`buildProcessingLine` add one `StructureState` with `resaleValueCents` (`postharvest.ts:372-382`, `value-added-processing.ts:539-546`); `computeNav` sums `structures` (`scoring.ts:559`) | source-verified |
| Finished lots in inventory | graded/`processed_bouquet` lots have `valueCents`; NAV reads inventory | source-verified |
| Cost/capital one posting | guards `ALREADY_INSTALLED`/`DUPLICATE_BATCH` precede ledger writes | source-verified |
| Spoilage write-down cash-neutral | `losses` debit / `inventory` credit once (`postharvest.ts:603-622`) | source-verified |
| Invariants across build/grade/decay | `assertStateInvariants` holds for structures, inventory and extended seams (`engine/state/invariants-*.ts`) | source-verified |

**Trace:** build → structure → NAV; process → lot value → NAV; Night decay → inventory write-down → NAV; sale → cash/receivables → NAV. No asset/proceeds double count found.
**Verdict:** PASS.
