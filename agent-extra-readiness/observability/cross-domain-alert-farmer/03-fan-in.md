# Stage 3 — Fan-in

## Question

Does `buildObservation` merge the feeds into one alert list with a deterministic, severity-first order, or does arrival order win?

## Intended contract (docs)

`lat.md/tools.md#Observations` states that `buildObservation` projects alerts into one `Observation`, caps notice volume, filters terminal work orders, and surfaces proposed orders as alerts. `lat.md/design-decisions.md#Hash order` says anything reaching observation JSON, prompts, or transcript hashes has an explicit order and that `buildObservation` sorts by code units via `compareCodeUnits`, not locale. `lat.md/engine-support.md#Zones and spatial readers` expects zone alerts to join the fan-in.

## What works

- `src/farmbench/engine/observe.ts#buildObservation:885-923` builds the base alert list from active events and non-terminal work orders, then sorts by `alertPriority` then `byId` (`compareCodeUnits`) — a deterministic primary/secondary key.
- `src/farmbench/engine/observe.ts#buildObservation:936-973` merges the 30+ domain feeds into `allAlerts` and **re-sorts the whole merged list** with the same comparator. This is the correct choke point: every feed's severity, not its arrival position, determines rank.
- `alertPriority:2182-2187` is explicit (`high→0`, `medium→1`, `low→2`, unlabeled→3) and `byId:2194` is locale-independent, satisfying the hash-order contract.
- In a plain seed-1 no-op season the merged order is monotone across all 1460 ticks: probe `alertPriorityViolationsAcrossAllTicks: 0`, samples at ticks 0/365/730/1095/1459 show `[high]`, `[high,low]`, `[]`, `[]`. So the fan-in itself is not broken in the common case.
- The `AlertObservation` shape (observe.ts:295-305) carries `id`, `kind`, `message`, `severity`, `status`, `expiresAtTick`, and `requires`, letting an agent act on an alert without a hidden-state lookup.

## What is broken or missing for an AI agent

- **The merge is not a single sort.** `src/farmbench/engine/observe.ts#buildObservation:1098-1107` constructs `cashFlowAlerts` with `severity:'high'`, but the returned object at line 1338 is `alerts: [...allAlerts, ...cashFlowAlerts]` — appended *after* the line 970 sort. A `high` payable-wall alert is therefore always placed below every `medium`, `low`, and unlabeled alert. Derived seed-1 probe: order `[ZONE_STRESS_ALERT(high), low, low, cash_flow:payable_wall(high)]`, cash alert at index 3 of 4.
- **The next stage re-breaks the order.** `src/farmbench/providers/prompt.ts#buildDayPrompt:320-326` trims alerts with `alerts.slice(-25)`, keeping the tail. Because the fan-in sorts high→low, the tail is the *lowest*-severity alerts. With 42 raw alerts the prompt showed 25 alerts, dropped the head critical zone alert, and kept the trailing cash-high alert at the bottom of 24 lows. The fan-in's good ordering is actively inverted at the agent boundary.
- Adjacent doc drift (not scored): `lat.md/tools.md#Observations` documents "up to four" opportunities, but `observe.ts#MAX_OBSERVED_OPPORTUNITIES:45` is 8 and the return slice at line 1216 uses that constant.

## Fix

1. Move `cashFlowAlerts` into the `allAlerts` spread at observe.ts:936-969 (or re-sort the final array): `alerts: [...allAlerts, ...cashFlowAlerts].sort(alertCompare)` so one comparator governs every feed.
2. Replace `slice(-25)` at `prompt.ts:325` with a severity-preserving head cap (`slice(0,25)`) and add `window.truncatedAlertIds` so an agent can tell what was withheld.
3. Add a unit test that a `high` cash-flow alert outranks a `low` event alert in both `buildObservation(...).alerts` and the rendered prompt.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:885-923`, `:936-973`, `:1098-1107`, `:1338`, `#alertPriority:2182`, `#byId:2194`, `#MAX_OBSERVED_OPPORTUNITIES:45`; `src/farmbench/providers/prompt.ts#buildDayPrompt:320-326`; `--seed 1` probe fields `B_baseline`, `C_severityOrder`, `D_promptTrim`, `F_season`, and `cleanSeverityOrder`.
