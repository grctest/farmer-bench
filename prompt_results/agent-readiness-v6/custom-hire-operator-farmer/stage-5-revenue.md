# Stage 5 — Revenue

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `accept_custom_job`, `record_ancillary_income`, `get_cash_flow_statement` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Published rate × units, owner hours, phase/season caps and direct costs gate both revenue paths. | src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents; src/farmbench/engine/custom-job-market.ts#customJobOwnerHours | source-verified | Pass |
| Executed | `acceptCustomJob` and `cappedAncillaryIncomeCents` post balanced cash entries once; duplicate acceptance is idempotent. | src/farmbench/engine/custom-job-market.ts#acceptCustomJob | source-verified | Pass |
| Effective | `customWorkMarginCents`, `customWorkLateLiabilityCents` and `ancillaryDominanceGuard` derive economics from state; caller rate/unit/client marks rejected. | src/farmbench/engine/ancillary-income.ts#customWorkMarginCents / #customWorkLateLiabilityCents | source-verified | Pass |
| Observable / recoverable | Cap and liability refusals are specific with enabling tools. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | `revenueCents` consistently `netCents` in record, result and ledger (V26-04 fixed). | src/farmbench/engine/finance.ts#recordCustomWorkSale | source-verified | Pass |
| Repeatable / economical | Repeatable revenue cycle; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
