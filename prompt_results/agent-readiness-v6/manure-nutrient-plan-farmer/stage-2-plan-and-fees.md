# Stage 2 — Plan and fees (manure / nutrient plan)

**Stage verdict:** Not functional.

**Scope:** `file_report` with `mmp`/`mmp_initial`/`mmp_annual_update`, `record_construction_review`; fee caps, anniversary timing, construction review, soil-test/P-index cadence, retention, simulation-only status; `get_nmp_status` synthetic N-plan vs the mandatory MMP path.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`file_report`, `get_nmp_status`, `record_construction_review`) | source-verified | M/A/E filings. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`report_type`, `reportType`) | source-verified | Aliases exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handler. |
| Handler | `src/farmbench/tools/registry/compliance.ts` | source-verified | Fee-collecting filings vs status reads. |
| Engine mutation | `src/farmbench/engine/manure-management.ts#manureManagementAnnualFeeCents`, `#MMP_INITIAL_FILING_FEE_CENTS`, `#MMP_ANNUAL_FEE_CAP_CENTS`, `#mmpAnniversaryMonthDue`, `#mmpSoilSamplesRequired`, `#syntheticNmpThresholdEnforcementStatus` | source-verified | Fee/cadence helpers; cadence reported unconfigured. |
| Scheduler / Night caller | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | source-verified | Deadline sweep wired. |
| Persisted state / invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified | Sub-threshold filings invalid. |
| Observation | `src/farmbench/engine/observe-alerts.ts` | source-verified | No MMP fee-due alert naming `file_report`. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Filing fees post only if MMP required. |

## Positive path

The fee helpers (`manureManagementAnnualFeeCents`, cap/floor constants) and anniversary/soil-sample cadence helpers exist and a simulation-only status is published; `record_construction_review` is exposed.

## Negative / guard path

MF-01 makes the mandatory MMP path unreachable in playable state. Independently, `manureManagementStatus` still reports `annualUpdateEnforcement: 'unconfigured'` (manure-management.ts:152) and `constructionPermitEnforcement: 'unconfigured'` (:165), and the per-year cadence helpers remain local with no live due-flag computation; `get_nmp_status` reports a synthetic threshold-enforcement status rather than enforcing the MMP.

## Findings

- MF-01 (Critical): mandatory MMP path unreachable — [findings-and-fixes.md](findings-and-fixes.md).
- MF-03 (Medium): cadence enforcement `unconfigured` — [findings-and-fixes.md](findings-and-fixes.md).
- MF-06 (Low): no MMP fee-due/filing alert in observation — [findings-and-fixes.md](findings-and-fixes.md).
