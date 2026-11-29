# Stage 6 — Alerts

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observe.ts#buildObservation`; `observe-alerts.ts`; finance notices | live | source-verified |
| Reachable | state-derived payable/deadline warnings | source-verified |
| Executed | observation truncation preserves severity | source-verified |
| Effective | credit denials/overdistress warnings name next tool | source-verified |
| Observable | `get_upcoming_obligations`, `get_profit_levers` | visible | source-verified |
| Settled | rejection paths preserve state | source-verified |
| Repeatable | next tick re-emits | source-verified |

## Complete trace

Payable/deadline alerts, finance notices, credit denials and overdraft warnings are emitted with enabling tools; rejection is non-destructive and highest-severity cash warnings survive truncation. No source-verified finding.
