# Stage 7 — Profit and repeatability

Persona question: can the agent complete on-time filings, a PPE purchase, payroll and a second annual cycle within the horizon and see penalties/injuries and compliance costs reach cash or NAV?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | stages 1-6 tools |
| Reachable | Partial | second annual cycle needs the year boundary to reset filing uniqueness |
| Executed | Partial | individual paths traced; cycle not run |
| Effective | Partial | costs reach `fines`/`cash`/`equipment`; injury reduction bounded by F-83-1 |
| Observable/recoverable | Pass | status and notices per step |
| Settled/durable | Not verifiable | year boundary not probed |
| Repeatable/economical | Not verifiable | no fixed-seed 365-day run |

## Trace

- **Tool/schema:** `file_labour_compliance` ×N → `buy_ppe` → `pay_payroll` → next year.
- **Registration/availability:** all present.
- **Handler/engine mutation:** stages 2-5.
- **Scheduler/Night caller:** `advanceLabourComplianceNight`, `payrollPenaltyNight`.
- **Persisted state/invariants:** filings keyed by `yearIndex` (annual uniqueness resets), `penalizedYears`, obligations, PPE lines.
- **Observation/alert:** `get_labour_compliance_status`, `get_safety_status`, `get_upcoming_obligations`.
- **Ledger/NAV:** filing and payroll penalties debit `fines` and credit `cash`; PPE debits `equipment`; `scoreFarmRun` reads these balances.
- **Source symbols:** `scoreFarmRun`, `advanceLabourComplianceNight`, `payrollPenaltyNight`, `buyPPE`.
- **Evidence class:** source-verified for path existence; no runtime or economic evidence.

## Result

- Technical support: **partially functional** (F-83-1, F-83-2).
- Economic viability: **not established.** Whether "paperwork-clean" is profitable relative to penalty exposure was not measured, and a single seed would not prove it. The second annual cycle is **Not verifiable** without a run.
