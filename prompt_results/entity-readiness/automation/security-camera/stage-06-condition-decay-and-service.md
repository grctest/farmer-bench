# Stage 6 - Condition decay and service

**Verdict: Fully functional.** Wear, the worn-out stop, the pro-rated repair
price, the 10% service-due alert and the enabling tool are all live and
single-sourced. (The economics of wear are reported in stage 12.)

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `service_automation` (`operations`, `M/A/E`, order 77), generated schema exposes `assetId`; `get_automation_status` publishes `service`, `conditionAlerts`, per-asset `serviceDue`/`enablingTool`. | source-verified |
| Registration / availability predicate | One entry, no `available`/`prerequisite`. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (lines 826-873): `UNKNOWN_ID`, `NO_REPAIR_NEEDED` → `PRECONDITION_FAILED` with condition and annual maintenance, `INSUFFICIENT_FUNDS`, success with `costCents`, `conditionBefore`, `conditionAfter: 100`, `serviceDueThresholdPct`, `annualMaintenanceCents`. | source-verified |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` sets `conditionPct: 100`; `src/farmbench/engine/automation-assets.ts#useAutomationAsset` decrements by 1 and refuses at ≤ 0. | source-verified |
| Scheduler / Night caller | `automation.ts#executeAutomationAsset` calls `useAutomationAsset` once per executed asset per Night; `assetForRule` excludes condition 0 so a worn asset stops executing. | source-verified |
| Persisted state / invariants | `conditionPct` bounded 0..100 by `assertLeverageState`; `lastMaintenanceYearIndex` is not touched by service (repair is not billing). | source-verified |
| Observation | `automationServiceObservation` (per-asset condition, serviceDue, wornOut, serviceCostCents, enablingTool, serviceDueDay; counts; lowest condition; next cost); `automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: service_automation`). Both are in `get_automation_status` and the observation alert fan-in. | source-verified |
| Ledger / NAV settlement | Repair posts `equipment` debit / `cash` credit of `automationRepairCostCents`; NAV rises by the restored condition-scaled capital (`scoring.ts#automationCapitalCents`). | source-verified |
| Exact source symbol | `useAutomationAsset`, `serviceAutomationAsset`, `automationRepairCostCents`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `automationServiceObservation`, `automationAssetConditionAlerts` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** `service_automation {assetId}`; no caller price.
- **Registration / availability.** Available in every interactive phase of a
  day (`M/A/E`), no power or rule requirement to service.
- **Handler.** Re-reads the asset from state, prices from the profile, posts
  once and returns the serviced state.
- **Engine mutation.** `conditionPct` 100; ledger entry only when the cost is
  positive (a 100-condition service is refused earlier).
- **Scheduler / Night caller.** Wear happens in the rule/asset pass; a worn
  asset is no longer returned by `assetForRule`, so the Night logs an advisory
  instead of executing it.
- **Persisted state / invariants.** Condition survives the year boundary; the
  next season still shows the same condition and due-service state.
- **Observation.** The status tool reports the exact repair cost and the alert
  carries the enabling tool `service_automation`.
- **Ledger / NAV.** `costCents = round(30,000 × (100 − condition)/100)`;
  maximum 30,000 at condition 0. At condition 1 it is 29,700 and restores
  396,000¢ of NAV, which is a 13.3× book-to-cash ratio (stage 12).
- **Exact source symbol / evidence.** See matrix - source-verified.

## Stage checks

| Check | Result |
|---|---|
| `useAutomationAsset` decrements 1 per executed Night | PASS (`automation.ts:258`) |
| Returns `undefined` when worn out | PASS (`automation-assets.ts:257`) |
| `serviceAutomationAsset` restores to 100 at `automationRepairCostCents` | PASS |
| Cost is at most 30,000¢ | PASS (`annualMaintenanceCents` 30,000 × 100%) |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives an alert | PASS (status tool and observation fan-in) |
| A worn-out asset stops executing until serviced | PASS (`assetForRule` condition filter) |
| Service refuses a full-condition asset | PASS (`NO_REPAIR_NEEDED`) |
| Service refuses without cash | PASS (`INSUFFICIENT_FUNDS`) |

## Notes

- Wear happens only on executed Nights: an unbound or unpowered camera never
  wears (SC-01), and a powered, bound camera wears even though its effect is
  notice-only (SC-02).
- The repair price is derived from annual maintenance (30,000¢) while resale
  and NAV are derived from capital (400,000¢), so one condition point costs
  300¢ to restore and carries 4,000¢ of NAV. That asymmetry is reported in
  stage 12, not as a stage-6 defect.
