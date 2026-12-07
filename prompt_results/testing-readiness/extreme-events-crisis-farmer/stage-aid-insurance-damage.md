# Stage: disaster aid, insurance and damage math

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `evaluateDisasterAid` | yes | yes | aid tools | yes | decision | receivable | yes |
| 30-day notice | yes | yes | evaluate | yes | `LATE_NOTICE` | per claim | yes |
| 45-day lag | yes | yes | evaluate | **truncated at year end** | `dueDay` | per claim | yes |
| `report_crop_loss` 72h | yes | yes | insurance tool | yes | notice | per claim | yes |
| loss factors | yes | yes | agronomy/insurance | yes | observation | per event | yes |

## Trace

- Tool/schema: `apply_grant` / aid tools in `src/farmbench/tools/registry/disaster-aid.ts`; `get_disaster_aid_status` is read-only.
- Registration/availability: `evaluateDisasterAid` (`src/farmbench/engine/disaster-aid.ts:355`) is called by the aid tool path. Constants: `DISASTER_AID_NOTICE_DAYS = 30` (`:43`), `DISASTER_AID_LAG_DAYS = 45` (`:53`).
- Handler: the evaluator requires an active event on the loss day, notice within 30 days, known and required documents, agreement with the state-backed filing (documents, loss day, acres), acre bounds, a filing, and the recovery cap; then it prices acres x rate capped by pool and remaining recovery (`disaster-aid.ts:355-511`).
- Engine mutation: an eligible decision returns `paymentCents`, reduced `poolRemainingCents` and `dueDay`.
- Scheduler/Night caller: the aid receivable settles later; `dueDay` is the schedule.
- Persisted state/invariants: filings and recovery records are validated by the hub.
- Observation/alert: `disasterAidStatus` (`disaster-aid.ts:298`) shows live events, documents, cap, loss day and claimed flag, with the 30-day countdown.
- Ledger/NAV: the receivable enters finance; insurance settlement is separate (`src/farmbench/engine/insurance-engine.ts`).

## Gap

The 45-day lag is computed as `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)` (`disaster-aid.ts:507`). For a claim reported on day 321 or later the due day clamps to 365, so the lag shrinks to as little as 0 days, and the decision carries no year index, so a receivable can never cross into the next crop year. `lat.md/information-programs.md:31` states a 45-day receivable lag. Recorded as `EVT-02`.

## Damage math

`eventLossCents` clamps magnitude to 1 and the compound factor to 2, so a loss never exceeds quoted exposure (`src/farmbench/engine/events-breadth.ts:128-149`). `eventSeverityMagnitude` bounds severity x compound to 0..1 (`src/farmbench/engine/events.ts:447-456`). Hail/frost/heat factors are applied through the active-event checks in agronomy (`src/farmbench/engine/agronomy.ts:1226-1232`, `1391-1396`) and grid hail (`src/farmbench/engine/spatial/grid-tick.ts:1209`). No double-application was found in the sampled paths.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
