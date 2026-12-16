# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are installed controls, open alarms, patrol recency, deterrence, power needs, coverage gaps and next enabling tools visible before a theft night?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_security_status`, `get_observation`, `get_automation_status`, `get_power_status` |
| Registration | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (five tools: install, patrol, raise alarm, investigate, status) |
| Handler | status → `src/farmbench/engine/farm-security.ts#securityStatusView` (with optional site), `#securityAlerts` (580) |
| Engine reads | controls with condition/expiry, alarms, patrol stamps, `#theftDeterrenceFactor` (481), `#theftExposureFactor` (101), `powerAvailable` |
| Observation | alarms high-severity, coverage gaps, enabling tools
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
