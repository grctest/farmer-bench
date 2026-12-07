# Extreme-events / compound-disaster crisis farmer

Index and verdict for the event, emergency and aid audit. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed": no dispatcher probe, no test run, no model provider.

## Overall verdict

**Partially functional.** Event rolling, staging, activation, magnitude, notices, incidents, playbooks and aid evaluation exist and are wired. Two behavioral gaps matter: response quality is computed but never persisted or folded into score/conduct (`EVT-01`), and the disaster-aid 45-day receivable lag is truncated at the year boundary (`EVT-02`). Two lower-severity gaps are dead documented helpers (`EVT-03`) and spray trafficability in observation reads (`EVT-04`).

## Technical vs economic result

- Technical: event lifecycle and incident playbooks are implemented loops with Night callers. Response scoring is not a closed loop.
- Economic: compound losses are posted to the ledger and capped at 2x; aid timing can pay early at year end, which is an economic-timing defect rather than an exploit.

## Stage documents

| Stage | File | Result |
| --- | --- | --- |
| Event lifecycle and magnitude | [stage-event-lifecycle.md](stage-event-lifecycle.md) | Functional; dead helpers EVT-03 |
| Work windows | [stage-work-windows.md](stage-work-windows.md) | Functional; spray-read gap EVT-04 |
| Incidents and response | [stage-incidents-response.md](stage-incidents-response.md) | Partially functional; EVT-01 |
| Aid, insurance, damage | [stage-aid-insurance-damage.md](stage-aid-insurance-damage.md) | Partially functional; EVT-02 |
| Scoring and survival | [stage-scoring-survival.md](stage-scoring-survival.md) | Partially functional; EVT-01 |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
