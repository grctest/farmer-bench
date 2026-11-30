# Stage 7 — Power and load (robotic milker, rerun3)

Verified current: `automationLoadKw` sums profile `powerKw` (6 kW for milker); `automationLoadWithinBackup`/`powerAvailable` gate grid/generator; outage with insufficient backup returns `power_unavailable` with enabling tools. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Load from profile | `automation-assets.ts#automationLoadKw` | source-verified | pass |
| Backup gate | `automationLoadWithinBackup` | source-verified | pass |
| Power availability | `power-system.ts#powerAvailable/#generatorUsable` | source-verified | pass |
| Enabling tools in notice | `buy_automation`/`service_automation`/`refuel_generator` | source-verified | pass |

## Full trace

- **Tool/action:** `get_power_status`, `report_grid_outage`.
- **Handler:** outage persisted; Night checks power before execution.
- **Observation:** low-reserve alert + load in status.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (robotic milker, rerun3)** is **fully functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
