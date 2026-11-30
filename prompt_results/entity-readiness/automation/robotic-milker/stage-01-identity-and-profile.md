# Stage 1 — Identity and profile (robotic milker, rerun3)

Verified current: `robotic_milker` is a profile-derived capital asset (18,000,000¢, 900,000¢/yr, 6 kW, 4 h saved, 1.5 h required, min 40 dairy head, `ruleKind='set_milking'`). Verdict: mostly functional (RM-04 doc).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile values | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker` | source-verified | pass |
| Kind membership | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` includes `'robotic_milker'` | source-verified | pass |
| Max assets | `automation-assets.ts#MAX_AUTOMATION_ASSETS=20` | source-verified | pass |
| Scale from state | `automation-assets.ts#scaleFor` | source-verified | pass |
| Status exposes condition/service/load | `get_automation_status`, `automationLoadKw` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `buy_automation`.
- **Handler:** reads profile only; no caller-supplied economics.
- **Observation/NAV:** condition/due-service alerts; capital in equipment NAV.

## Findings / now-fixed

- RM-04 (Low): cite the leaf owner `automation-profiles.ts`.
- Now-fixed: all numbers are profile-derived.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (robotic milker, rerun3)** is **fully functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
