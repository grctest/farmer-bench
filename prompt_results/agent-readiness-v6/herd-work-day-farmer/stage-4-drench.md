# Stage 4 - Drench decisions

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_herd_work action=drench {sessionId, product, fecEpg?, daysSinceFec?}` registered once. |
| Reachable | pass | Requires an open drench session, a real product and a qualified operator. |
| Executed | pass | `src/farmbench/engine/herd-work.ts#runDrenchDecision` derives FEC from the latest diagnostic when not supplied, applies `drenchEfficacy` from `src/farmbench/engine/livestock-husbandry.ts`, records treatment (`src/farmbench/engine/livestock-health.ts#recordTreatment`) and completes the session.
| Effective | pass | Resistance compounds per product; withdrawal ticks propagate to every sale outlet through `livestockSaleGate`; residue-tested products are gated.
| Observable / recoverable | pass | Response reports withdrawal ticks and gated products; a fabricated FEC cannot bypass the product gate without being reflected in the response.
| Settled / durable | pass | Treatment records and withdrawal persist across ticks.
| Repeatable / economical | pass | Resistance-aware repeats are supported.

## Trace

- Tool: `manage_herd_work {action:'drench'}`.
- Engine: `runDrenchDecision`, `drenchEfficacy`, `recordTreatment`, `withdrawalTicksRemaining`, `livestockSaleGate`.
- Night caller: withdrawal countdown.
- Persisted state: drench resistance, last product, treatment records.
- Observation/alert: status and alerts.
- Ledger/NAV: product cost.
- Exact symbols as above.

## Notes

No defect found. The efficacy owner is `livestock-husbandry.ts`, as the prompt states.
