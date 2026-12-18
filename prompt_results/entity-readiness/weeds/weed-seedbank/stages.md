# weed seedbank — stage trace index

This audit uses **one document per section-3 stage** (see README). Evidence
class: **source-verified**; no runtime probe. Gates: Exposed / Reachable /
Executed / Effective / Observable / Settled / Repeatable.

| Stage | Result | Document |
|---|---|---|
| 1 Identity and state | fully functional | [stage-01-identity-and-state.md](stage-01-identity-and-state.md) |
| 2 Dynamics and live callers | fully functional (WS-02 caveat) | [stage-02-dynamics-and-live-callers.md](stage-02-dynamics-and-live-callers.md) |
| 3 Advisory separation | fully functional (by design) | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) |
| 4 Control decision and economics | fully functional | [stage-04-control-decision-and-economics.md](stage-04-control-decision-and-economics.md) |
| 5 Cross-season persistence | fully functional (source-derived) | [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) |
| 6 Observation and alerts | fully functional | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 Failure modes and recovery | partially functional (WS-01) | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 Profit, invariants, repeatability | not verifiable (source-only) | [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) |

Each stage document carries its own evidence matrix and the complete trace
(public tool/schema, registration/availability, handler, engine mutation,
scheduler/Night caller, persisted state/invariants, observation/alert,
ledger/NAV settlement, exact source symbol, evidence class).
