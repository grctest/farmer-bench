# Stage 6 — Alerts (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`buildObservation`, payable/deadline alerts, finance notices, credit denials and overdraft/distress warnings reach exact next tools; truncation preserves high-severity cash warnings and rejections preserve state.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Observation builder | `observe.ts#buildObservation` | source-verified |
| Payable/deadline alerts | `observe-alerts.ts#noticeEnablingTool`; `finance.ts#get_upcoming_obligations` | source-verified |
| Credit denial notices | `calibrated-finance.ts#commercialDenialReason` | source-verified |
| Distress warnings | `credit.ts#applyOverdraftDistress:529` | source-verified |

## Complete trace

- **Public tool/action & schema:** read tools from stage 1; alerts are observation-driven.
- **Registration & availability:** `phase:'*'` reads.
- **Handler:** `buildObservation` ranks alerts; `noticeEnablingTool` names next tool.
- **Engine mutation:** none on read path.
- **Scheduler/Night caller:** `covenantsNight`/`settlementSweepsNight` emit notices.
- **Persisted state/invariants:** rejection paths leave state unchanged.
- **Observation/alert:** highest-severity cash warning survives truncation (source-supported ordering).
- **Ledger/NAV settlement:** none on read path.
- **Exact source symbols:** `observe.ts#buildObservation`, `observe-alerts.ts#noticeEnablingTool`, `calibrated-finance.ts#commercialDenialReason`.

**No finding.** No runtime probe of truncation ordering was executed; source ordering is verified.
