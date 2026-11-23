# Stage 2 — Descriptive vs real

## Question

Is `get_value_of_information` descriptive only, and which tools in `infoEconomyToolEntries` actually purchase and debit cash?

## Intended contract (docs)

`lat.md/tool-catalog.md#Info, compliance, and systems` says "`infoAdviceToolEntries` and `infoValueToolEntries` sell information" — ambiguous about which of them mutates cash. The actual description of `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:71-72`) says "This is descriptive only." `lat.md/precision-agronomy.md#Scouting` and `#Strip trials` name the priced visit/trial helpers; `lat.md/information-programs.md#Sensors and subscriptions` names sensor and subscription purchases.

## What works

- `get_value_of_information` behaves exactly as described: the `--seed 1` trace shows `ok: true`, data keys `sensors`, `subscriptions`, `scouting`, `trialEstimates`, `forecastCalibration`, and **cash delta 0** both before and after purchases. It reads state; it never calls `payCash`.
- Its handler (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:73-114`) composes only readers: `activeSensors`, `activeSubscriptions`, `stripTrialEstimate`, `forecastCalibrationReport` and the scouting history.
- `infoValueToolEntries` also exposes three aliases (`list_sensors`, `get_strip_trials`, `set_marketing_plan`) that reuse real handlers via `implementedTool` (`src/farmbench/tools/registry/info-value.ts:16-25`), so the descriptive group is visibly connected to the purchase group.

## What is broken or missing for an AI agent

- **The descriptive report cannot express ROI.** Its fields are inventory lists and precision estimates; there is no `spendCents`, `benefitCents`, `decisionsChanged`, or `settledDelta` field. An agent following the catalog has no tool that answers "did my $707 of information pay?"
- **`list_sensors` and `get_strip_trials` rename actions on shared handlers.** `infoValueToolEntries` spreads `get_sensors` and `get_trial_results` but changes `name`/`action` to `list_sensors`/`get_strip_trials` (`info-value.ts:33-63`). The handlers ignore `action`, so dispatch succeeds, but the registry now advertises two names for the same read; an agent may spend rounds discovering which is canonical.
- **The real purchase set is only discoverable from source or tool descriptions.** `infoEconomyToolEntries` contains 13 tools, of which exactly four debit cash; the registry does not mark `purchases: true` or publish a cost field in the tool schema, so the descriptive/real distinction is prose-only.

## Fix

1. Extend the `get_value_of_information` payload with a `roi` block: `spendCents` summed from `info.sensors[].costCents`, `subscriptionRecords[].costCents` and `scoutingHistory[].records[].costCents`/`stripTrials[].costCents`, plus `decisionsChanged` sourced from a new info-attribution seam (stage 6 fix).
2. Drop the `list_sensors`/`get_strip_trials` aliases or make them true aliases with `aliases: ['get_sensors','get_trial_results']` in the registry metadata so providers see one canonical tool.
3. Add `kind: 'read' | 'purchase'` and `costCents` metadata to each `OrderedToolDefinition` in `infoEconomyToolEntries`, and project it into `get_value_of_information` so an agent can enumerate purchasable tools and their prices in one call.

## Evidence citations

`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:33-116`, `#implementedTool:16-25`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries:242-1143`; `--seed 1` probe `trace[1..2]` (`descriptive:before` cashDelta 0) and `toolSurface.infoEconomyNames/infoValueNames`.
