# Findings and fixes

Re-derived on 2026-12-28 from the current tree for the `ventilation_controller` entity audit. Evidence class `source-verified` only; runtime behaviour was not re-probed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) / **High** (advertised capability dead, material mislead, economically exploitable) / **Medium** (partial mechanic, hidden state, material agent friction) / **Low** (localized schema/document/observation drift).

## Open findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-V1 | Low | `src/farmbench/tools/registry/operations.ts#get_automation_status` does not publish the last Night execution for an asset. Its `data` exposes `rules`, `assets` (condition/service), `totalLoadKw`, `service`, `conditionAlerts` and `security`, but no `lastNight` / per-asset `lastRun`. `src/farmbench/engine/observe-views.ts#projectAutomationView` does publish `lastNight` and per-asset `lastRun`, and `get_power_status` publishes `lastNightExecutions`, so an agent calling only `get_automation_status` cannot confirm whether the `frost_heater` rule executed or was advisory. | In `operations.ts#get_automation_status`, add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and, per asset, a `lastRun` resolved from `lastAutomationNight.executions` by asset-bound rule ids (mirroring `projectAutomationView`). |

No **Critical** or **High** finding is verified open for this controller.

## Resolved / not re-reported as open

- `generatedKwh` in the exported power schema — resolved by the fallback schema (`report_grid_outage`/`get_power_status`) and operations handler validation.
- Worn-out alert enabling tool — resolved to `service_automation` (`automationAssetConditionAlerts`, `get_automation_status`).
- No resale — resolved by `sellAutomationAsset` and the `sell_automation` tool entry.
- `lat.md/scheduler.md#Capital automation` rule-authority statement and live upkeep posting — confirmed consistent with current source.

## Documentation notes (not findings)

- `operations.ts` does not define or re-export `buyAutomationAsset`; it imports the engine symbol and exposes it via the `buy_automation` tool. The prompt citation should point at `automation-assets.ts#buyAutomationAsset` (or the `buy_automation` handler).
- The `no_execution_seam` advisory path appends an `AUTOMATION_RULE_ADVISORY` notice, which is the only state write on that path (no economic/herd mutation). This matches the advisory-trap intent and is not a defect.
- Three helpers the prompt flagged as possibly test-only (`automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`) all have non-test live callers (see `verification.md` §3).

## Regression scenarios for F-V1

- **Positive:** Build a state with a serviced, powered `ventilation_controller` bound to an enabled `frost_heater` rule on a frost night (`seed='farmbench'`, day 320); run `runNightAutomations`; assert `get_automation_status` reports a non-null `lastNight` whose execution has `applied:true` and the rule id, and that the per-asset `lastRun` matches.
- **Negative:** Run the same Night with no installed asset / no enabled rule; assert `get_automation_status` `lastNight` shows the advisory (`applied:false`, `no_execution_seam`/`no_enabled_rule`) and does not fabricate a successful execution.
