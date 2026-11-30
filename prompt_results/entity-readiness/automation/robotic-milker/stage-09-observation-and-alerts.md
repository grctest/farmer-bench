# Stage 9 — Observation and alerts (robotic milker, rerun3)

Verified current: `get_automation_status`, `get_power_status` and `buildObservation` disclose condition, load, rule, last execution and enabling tools; the previously "test-only" alert helpers have live callers. Verdict: mostly functional (RM-05 doc).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status tool | `tools/registry/operations.ts#get_automation_status` | source-verified | pass |
| Condition alerts live caller | `automationAssetConditionAlerts` via `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Service observation live caller | `automationServiceObservation` via `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Power alert live caller | `lowGeneratorReserveAlert` via `get_power_status` and `observe-views.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `get_power_status`.
- **Handler:** returns service observation, condition alerts, low-reserve alert.
- **Observation:** `buildObservation` merges automation notices with deadlines/enabling tools.

## Findings / now-fixed

- RM-05 (Medium): the "test-only callers" claim is refuted — doc correction only.
- Now-fixed: no phantom test-only count.

## Renewal (current source, 2026-11-30)

**Stage 9 — Observation and alerts (robotic milker, rerun3)** is **mostly functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. Fully functional now: asset helpers have live status/observation callers (RM-05 resolved). Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
