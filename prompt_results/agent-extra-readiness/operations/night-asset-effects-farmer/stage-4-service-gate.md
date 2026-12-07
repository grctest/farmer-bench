# Stage 4 - Service gate

Does `serviceAutomationAsset` keep an asset serviced and eligible for its effect?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `service_automation`. |
| Registration/availability | Registered (`src/farmbench/tools/registry/operations.ts:707-731`); engine `src/farmbench/engine/automation-assets.ts:462-503`. |
| Handler | Finds asset, requires cash >= annual maintenance, posts `equipment` debit / `cash` credit, sets `conditionPct: 100`. |
| Engine mutation | Condition restored to 100. |
| Scheduler/Night caller | Eligibility read by `assetForRule` (`conditionPct > 0`) during Night. |
| Persisted state/invariants | `conditionPct` persisted; `lastMaintenanceYearIndex` is **not** touched. |
| Observation/alert | Status shows condition/serviceDue after service. |
| Ledger/NAV | Posts a real expense and reduces cash. |
| Source symbol | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`. |
| Evidence class | source-verified. |

## Trace

Service genuinely restores eligibility: a worn-out asset (condition 0) is skipped by `assetForRule`, and after service it is 100 and eligible again. No wear is double-charged by servicing.

The defect (finding F15-2) is economic: the service fee equals `annualMaintenanceCents`, and `chargeAutomationAnnualMaintenance` bills that same amount on day 1 based on `lastMaintenanceYearIndex`. Because service does not stamp the year, an asset serviced in year Y pays the annual fee twice. Service also has no precondition - an agent can service a full-condition asset and pay for nothing.

This stage is partially functional.
