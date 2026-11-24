# Stage 2 — Acreage reports (acreage reporting, v4)

Report filing is unchanged from v3 and remains idempotent and state-derived.

**Works (AR-10 FIXED).** `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1177-1219`) validates crop/filedAcres/year, deduplicates via `parseAcreageReportKey`, and `src/farmbench/engine/programs.ts#acreageReportKey` keys the report by year/crop. `fsaEligibility` is enforced at filing (`:561`), the day-30 deadline returns `DEADLINE_PASSED` at day 31 (`:518`), and recoverable codes map to `rejected` via `toolStatusForCode`.

**No new defect.** Filing a report with accurate acres now feeds a readout that agrees with settlement (stage 3).
