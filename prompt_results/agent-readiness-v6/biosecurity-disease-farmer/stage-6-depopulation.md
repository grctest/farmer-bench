# Stage 6 - Depopulation (order, indemnity)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {depopulate, depopulation, depopulation_order}` registered once. |
| Reachable | pass | Requires a herd under a reportable order and a head count. |
| Executed | pass | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` authorizes the plan, removes remaining head, values removed animals and computes indemnity from `DEPOPULATION_INDEMNITY_RATE = 0.5`. |
| Effective | pass | Caller `indemnityRate` is rejected; only the published rate applies. Remaining head/value are removed from the herd and the government payment posts. |
| Observable / recoverable | pass | The plan reports allowed/head/value/indemnity/reason; a refusal names the reason. |
| Settled / durable | pass | Indemnity posts once (once-keyed); disposal obligation is left visible.
| Repeatable / economical | pass | One order per herd; further orders refused. |

## Trace

- Tool: `manage_livestock {action:'depopulate'}`.
- Engine: `depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE`.
- Night caller: disposal/predation.
- Persisted state: herd head/value, government payment.
- Observation/alert: depopulation notice.
- Ledger/NAV: indemnity receivable/cash, herd value removal.
- Exact symbols as above.

## Notes

No defect found.
