# Stage 6 — Deadlines (manure / nutrient plan)

**Stage verdict:** Partially functional.

**Scope:** `sweepMmpDeadlines` inside `settlementSweepsNight`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `recordConstructionReview` into notices and ledger charges; actionable `get_mmp_status`/`file_report` recovery and horizon checks.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`file_report`, `get_mmp_status`, `record_construction_review`) | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Report keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handler. |
| Handler | `src/farmbench/tools/registry/compliance.ts` | source-verified | Filings/reviews. |
| Engine mutation | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, `#MMP_LATE_PENALTY_PCT`, `#MMP_LATE_PENALTY_CAP_CENTS`, `#recordConstructionReview`, `#CONSTRUCTION_REVIEW_AU_THRESHOLD` | source-verified | Deadline penalties/charges. |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (106), `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Sweep called in current order. |
| Persisted state / invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified | Filing markers bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/manure-storage.ts#manureAlerts` (613–649) | source-verified | No MMP deadline alert naming `file_report`. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Late penalties post if path reached. |

## Positive path

`sweepMmpDeadlines` is wired into `settlementSweepsNight` (lending-night.ts:106) and `createFinanceSystem` calls both deadline settlement and `advanceManureStorageNight` in the current order, so an MMP late charge would post once with the cap constants.

## Negative / guard path

MF-01 prevents the MMP path from ever becoming required, so the deadline sweep has nothing to charge in playable state; `manureAlerts` publishes only fill/cured notices, no MMP obligation alert naming `get_mmp_status`/`file_report`, so the agent receives no actionable deadline disclosure.

## Findings

- MF-01 (Critical): MMP path unreachable — [findings-and-fixes.md](findings-and-fixes.md).
- MF-06 (Low): thin MMP deadline/fee observation — [findings-and-fixes.md](findings-and-fixes.md).
