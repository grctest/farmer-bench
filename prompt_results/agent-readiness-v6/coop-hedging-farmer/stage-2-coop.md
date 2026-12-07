# Stage 2: Co-op

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: membership shares, cash/equity postings, capital-call payable, Night settlement, patronage split, failure write-down and NAV haircut.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `join_coop` | `finance.ts:1854` | source-verified | pass |
| Exposed | `coop_capital_call` | `finance.ts:1938` | source-verified | pass |
| Executed | capital-call Night | `settleDueCoopCapitalCalls` (`coop-system.ts:341`), called `lending-night.ts:129` | source-verified | pass |
| Executed | failure write-down | `writeDownCoopFailure` (`coop-system.ts:465`), called `lending-night.ts:132` | source-verified | pass |
| Executed | patronage Night | `patronageNight` (`transfers-night.ts:54`), called `finance-system.ts:181` | source-verified | pass |
| Effective | patronage split | `PATRONAGE_CASH_PCT = 0.5` (`coop.ts:14`) | source-verified | pass |
| Effective | capital call sizing | `capitalCallCents` (`coop.ts:120`) used `coop-system.ts:102` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `join_coop` and `coop_capital_call` are in the finance domain (`finance.ts:1854`, `1938`).
- **Registration/availability:** phase-gated finance tools.
- **Handler:** a capital call books `coop_equity` debit / `cash` credit (`coop-system.ts:413-429`) and updates `coop.equityCents` and `coop.capitalCallCents` (`coop-system.ts:440-447`).
- **Engine mutation:** insufficient cash defers the call seven days with a bounded deferral cap and an actionable notice (`coop-system.ts:360-411`).
- **Scheduler/Night caller:** `settleDueCoopCapitalCalls` and `writeDownCoopFailure` in `lending-night.ts:129-132`; `patronageNight` in `finance-system.ts:181`.
- **Persisted state/invariants:** scheduled call items are removed once posted (`coop-system.ts:437-439`); patronage is once per year via `lastPatronageYearIndex` (`transfers-night.ts:66`).
- **Observation/alert:** `COOP_CAPITAL_CALL`, deferral and cap notices (`coop-system.ts:375-385`, `450-457`).
- **Ledger/NAV:** equity is valued once in NAV (`scoring.ts:177`); a failure clears the whole `coop_equity` ledger asset (`coop-system.ts:489-492`).
- **Source symbol:** `settleDueCoopCapitalCalls` (`coop-system.ts:341`), `patronageNight` (`transfers-night.ts:54`).
- **Evidence class:** source-verified.

## Result

Co-op postings are once-per-year and have live Night callers. No defect found in the traced scope. Not re-probed at runtime.
