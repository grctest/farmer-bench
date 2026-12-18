# Stage 1 — Orientation

**Question:** does the agent's status view surface purchasable info tools, their costs and their enabling actions before any spend?

Docs: `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/providers.md#Prompt module`.

## What works

- The status view (`src/farmbench/engine/observe.ts#buildObservation`, `info` slice at ~L4114–L4221) publishes `availableSubscriptions` with `id`, `costCents`, `noiseMultiplier`, `durationDays`, `coveredSourceIds` and `enablingTool: 'subscribe'`. It also publishes `adviceSources` with `costCents`, `lagDays`, `accuracy`/`bias` and a top-level `enablingTool: 'get_advice'`, plus `activeSubscriptionIds` via `subscriptionIds`, retained `adviceReads` and `pendingAdvice` with `dueAt` and `costCents`. All of this is labelled `ADVISORY_PROJECTION_BASIS` with `settlementInput: false`, so an agent cannot mistake it for settled truth.
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`) names one info lever: `paid_weather_service` → `subscribe` (`src/farmbench/engine/profit-opportunities.ts` ~L398–L402).
- Full purchase pricing for sensors, subscriptions, scouting and trials is reachable before spend through `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`, `data.pricing` ~L173–L208), whose rows carry `costCents`, `ownerHours` and the exact enabling tools `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`, `submit_forecast`.
- The information tools are guaranteed a place in the prompt's tool-name slice: `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (~L221–L229) is consumed by `src/farmbench/providers/prompt.ts` (~L358), so a text-only agent sees their names even under a 200-name cap.

## What is broken / missing for an AI agent

- The status view does **not** surface owned sensors, field-walk/paid scouting results or trial results. `buildObservation`'s `info` slice has `subscriptionIds` but no sensor list, no `scoutingHistory` summary and no `stripTrials` summary (grep of `engine/observe.ts` for `sensors|scoutingHistory|stripTrial` returns no state-projection hits). Those states are only available through separate read tools (`get_sensors`, `get_scouting_history`, `get_trial_results`, `get_strip_trials`), so a one-call status check cannot establish the A/B arms.
- No alert, notice or opportunity hint names `get_value_of_information`: repo-wide grep finds the name only in its own file. The agent must infer that this read unlocks sensor/scout/trial pricing.
- `get_profit_levers` lists only `subscribe` as an info lever; `buy_sensor`, `scout_field_visit`, `run_strip_trial` are absent from `src/farmbench/engine/profit-opportunities.ts`.

## How to fix

1. Extend `buildObservation`'s `info` slice in `src/farmbench/engine/observe.ts` with `availableSensors` (id, costCents, enablingTool `buy_sensor`), a per-field `scouting` summary (latest focus/precision, enablingTool `scout_field_visit`) and a `trials` summary (id, confidence, enablingTool `run_strip_trial`), each under `ADVISORY_PROJECTION_BASIS`.
2. Add `enablingTool: 'get_value_of_information'` to that slice so the pricing/VOI read is discoverable from status.
3. Add `buy_sensor`, `scout_field_visit` and `run_strip_trial` entries to `src/farmbench/engine/profit-opportunities.ts` beside `paid_weather_service`, so `get_profit_levers` exposes every paid-info lever.

No runtime probe was run; this stage is source-verified only.
