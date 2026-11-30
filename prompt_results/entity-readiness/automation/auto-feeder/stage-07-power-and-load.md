# Stage 7 — Power and load (auto feeder, rerun3)

Verified current: `automationLoadKw` sums profile `powerKw` (3 kW for feeder); `automationLoadWithinBackup`/`generatorUsable`/`powerAvailable` gate grid/generator; a grid outage with insufficient backup returns `power_unavailable` with enabling tools. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Load from profile | `automation-assets.ts#automationLoadKw` (`:259-267`) | source-verified | pass |
| Backup gate | `automationLoadWithinBackup` (`:270-274`) | source-verified | pass |
| Power availability | `power-system.ts#powerAvailable/#generatorUsable/#advancePowerNight` | source-verified | pass |
| Enabling tools in notice | `buy_automation`/`service_automation`/`refuel_generator` | source-verified | pass |

## Full trace

- **Tool/action:** `get_power_status`, `report_grid_outage`.
- **Handler:** outage state persisted; Night checks power before execution.
- **Observation:** `lowGeneratorReserveAlert` + load in status.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
