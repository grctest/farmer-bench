# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Second cycle reuses the same owner identity | owner node is derived, never persisted, so no duplicate can accumulate across years (`delegation.ts:108-117`, `:144-153`) | source-verified |
| Guard paths fail safely | exhaustion and hour-cap refusals return unchanged state | source-verified |
| 365-day run reaches terminal state | not run in this audit (no runtime probe authorized) | not verified |
| Economic viability | owner hours cost 0; hired wages are priced; no generic reference profitability is claimed | source-verified for cost authority only |

## Trace

- Public tool/action: full season loop.
- Registry entry: n/a.
- Schema: n/a.
- Availability predicate: n/a.
- Handler: n/a.
- Engine mutation: n/a.
- Scheduler/Night caller: `runTick`.
- Persisted state/invariants: `assertStateInvariants`.
- Observation/alert: n/a.
- Ledger/NAV settlement: season scoring.
- Exact source symbols: `runTick`, `scoreFarmRun`.
- Evidence class: not verified at runtime.

## Assessment

Not verifiable in this source-only audit. A fixed-seed 365-day run is the required next probe (proposed seed `farmbench-audit-owner-01`, ruleset `standard`, owner-only opening).
