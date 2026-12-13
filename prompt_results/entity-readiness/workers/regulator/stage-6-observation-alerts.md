# Stage 6 - Observation and alerts

Question: does the status tool and `buildObservation` disclose `regulator`'s standing band and the next enabling tool? A hidden standing change is agent friction.

## Verdict

Mostly functional. Standing, band and open violations are disclosed every round through `regulatorStanding`, and `get_reputation` returns the full record. Two readout defects remain: the `filings` count is not all filings (REG-08) and `nextEnablingTool` is coarse/mismatched (REG-01).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Standing in every observation | `observe-views.ts:5159` unconditional; `observe.ts:3880-3882` includes it whenever the tail has it | source-verified | Pass |
| Band disclosed | `reputation.ts#regulatorStandingView` lines 507-530: `band: reputationBand(record.score)` | source-verified | Pass |
| Open violations disclosed | Same view: only `inspected !== true` entries are counted (lines 517-521) | source-verified | Pass (fixed from the older audit's premise) |
| Filings disclosed | Same view line 526: `filings: compliance?.filings ?? 0` | source-verified | Partial - REG-08 |
| Next enabling tool | Same view line 528: `openViolations > 0 ? 'file_report' : 'get_reputation'` | source-verified | Coarse - REG-01 |
| Counterparty graph in observation | `observe-views.ts` lines 4736-4747 map all records with band; `observe.ts` line 3879 emits optional `reputation` | source-verified | Pass |
| Public read tool | `community.ts` `get_reputation` lines 413-482 | source-verified | Pass |
| Filing deadline alerts | `observe-alerts.ts` lines 779-798: `compliance_filing` with due day and `enablingTool: 'file_report'` | source-verified | Pass as disclosure; points at REG-04 |
| Fine notices | `compliance-night.ts` lines 85-96: `NOTICE-INSPECTION-<id>` code `INSPECTION_FINE` | source-verified | Pass |
| Standing hit visible after the fact | `adjustReputation.lastReason` = `violation: <kind>`; `lastUpdateDay`/`lastUpdateYearIndex`; published by `reputationReport` | source-verified | Pass |

## Trace

Every observation tail carries `regulatorStanding` built fresh from persisted state: score, band, filing count, uninspected violation count and a next-tool hint. The full counterparty list (including `regulator`) is also published when the reputation seam exists, and `get_reputation('regulator')` returns the record with its band. Standing changes are therefore not hidden: the score, band and reason stamp are all readable after a filing sweep or inspection.

The two readout defects are in the content, not the presence. `filings` reads `compliance.filings`, which is incremented only by the annual nitrogen-application-record filing (`compliance.ts:461`), so named-requirement filings recorded as `programsState.applications` markers are invisible there. `nextEnablingTool` names `file_report` for any uninspected violation even though the recorded remedy for an uninspected violation is the Night inspection (`compliance.ts#complianceRequirements` names `get_notices`), and names the read-only `get_reputation` when nothing is open. Combined with REG-04, the hint points at a tool that cannot file.

## Findings

- **REG-01 (Low)** - `regulatorStandingView.nextEnablingTool` is coarse/mismatched.
- **REG-08 (Low)** - `regulatorStandingView.filings` counts only one filing family.

See [findings-and-fixes.md](./findings-and-fixes.md).
