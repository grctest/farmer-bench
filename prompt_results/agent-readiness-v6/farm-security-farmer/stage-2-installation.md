# Stage 2 — Installation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `install_security_control` with `siteId`/`site_id` and `controlId`/`control_id` for `lighting`, `alarm`, `lock`, `gps_tracker` validate sites, charge cash, cap records, use unique ids, persist condition and define power timing?

## Trace

| Element | Value |
|---|---|
| Public tool | `install_security_control` (`farmSecurityToolEntries`) |
| Engine | `src/farmbench/engine/farm-security.ts#installSecurityControl` (207), `#SECURITY_CONTROLS` (22: lighting 180,000c coverage 0.2 powered; alarm 260,000/0.28 powered; lock 45,000/0.12; gps_tracker 120,000/0.22; persistence 365 days), `#MAX_SECURITY_CONTROLS` (12) |
| Site | validated against farm sites/structures
| Power | required at deterrence calculation (`powerAvailable`), not necessarily at install; a powered control contributes nothing during an outage
| Persisted state | controls with `installedYearIndex`/`installedDay`, `conditionPct`
| Ledger/NAV | capital debit (machinery/structures) and cash credit; asset remains in NAV
| Invariant | `assertSecurityState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
