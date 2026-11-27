# Cross-domain-alert farmer — readiness audit index

Scope: one narrow systems lens — **does the alert fan-in preserve severity order, uniqueness, and late-activating seams?** The audit adopts an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public tool surface, traces the merged alert list from every `*Alerts` feed to the prompt, and checks whether a critical alert can be seen, ranked, and settled. It does **not** audit broad profitability, nutrient/tech trees, home life, or succession. Every documented guarantee was treated as suspect until a live caller and an observable effect were shown.

## Probe setup

All observed results came from real commands run against the workspace tree with the working Bun (`export PATH="/workspace/.tools:$PATH"`) and a unique data dir (`export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-06`). No live model provider was invoked. Probe scripts lived in `/tmp/opencode/probe-observability-06/` and imported the live `src/` modules by absolute path; no `src/`, `tests/`, or `lat.md/` file was edited. The tree parsed cleanly for every probe, so no mirror was needed. Values labeled "derived" start from a `createRun({seed:'1'})` state with one synthetic addition (a near-term obligation, a low-severity event, or a realism zone) to make a latent merge defect observable; the derivation is stated in each stage doc.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock {day:2, phase:"morning", ticks:4}`, `stateHash e4f7b0d0…` |
| Tool exposure + baseline | `bun /tmp/opencode/probe-observability-06/probe.ts` | 419 registered tools; `get_observation`/`get_zone_alerts` visible in morning; `invokeTool(get_observation)` → `ok:true`; fresh seed-1 state has `alerts: []` |
| Seed fan-in order (derived) | same probe, §C | `[ZONE_STRESS_ALERT(high), low, low, cash_flow:payable_wall(high)]` — the high cash alert sits **last**, index 3 of 4 |
| Prompt trim (derived, 42 alerts) | same probe, §D | `window.trimmedSections: ["alerts","events"]`; 42 raw alerts (2 high) → 25 prompt alerts (1 high); raw critical zone alert `high` dropped from prompt |
| Duplicate retention (derived) | same probe, §E | two `event:PROBE-DUP` entries with different messages both retained; `rawAlertIdsHaveDuplicates: true` |
| 365-day no-op season | same probe, §F | 1460 ticks advanced; alert-priority inversions across all ticks: `0`; samples at ticks 0/365/730/1095/1459 |
| Clean cash-shortfall order (derived) | `bun …/probe-action-clean.ts` | payables `14,054,000`c > cash `10,000,000`c; order `[zone high, low, low, cash high]` |
| Action + settlement (derived) | `bun …/probe-action-settle.ts` | `project_cash_flow` → `ok:true`, shortfall `4,054,000`c; `borrow_operating_line {amountCents:5000000}` → `ok:true`; cash `10,000,000`c → `15,000,000`c; `cashFlow.critical true→false`; alert gone |
| Borrow headroom (derived) | `bun …/probe-borrow.ts` | operating line `5,000,000`c; draws of `500k…5m` all `ok:true` and clear a smaller shortfall |
| Sleep-wake + duplicate crowding (derived) | `bun …/probe-wake-dup.ts` | finance-critical state: `criticalWakeAlerts: []`, `shouldWakeEarly: false`; 31 raw alerts/2 unique ids → prompt 25 all duplicates, critical zone alert absent |
| Enabling-tool schemas | `bun …/probe-schema.ts` | 9 alert-recovery tools registered; all expose generated fallback arg schemas (`machineId`, `operatorId`, `amountCents`, `complaintId`, `workOrderId`, …) |
| Scripted evidence year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1, `Canonical JSON does not allow values of type undefined` (adjacent blocker for stage 8) |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — observe tool registration, dispatch routing, and fixed-seed callability.
2. [Alert sources](02-alert-sources.md) — every `*Alerts` feed the observation pulls from, and the three that do not reach it.
3. [Fan-in](03-fan-in.md) — how `buildObservation` merges event/order/domain feeds into `Observation.alerts`.
4. [Severity order](04-severity-order.md) — the sort, the post-sort cash alert, and the prompt's tail-cap inversion.
5. [Uniqueness](05-uniqueness.md) — no id collapse, duplicate crowding under the prompt cap.
6. [Late-activating seams](06-late-activating-seams.md) — zone/pen critical alerts, severity-label collapse, and sleep wake coverage.
7. [Action](07-action.md) — reading an alert, calling a real tool, and settling it.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and the scripted-year blocker.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `buildDayPrompt` trims alerts with `slice(-25)`, keeping the *lowest*-severity tail; a critical zone alert at the head is dropped whenever >25 alerts exist.
2. **High** — `buildObservation` appends the `high`-severity cash-flow alert *after* the severity sort, so it ranks below routine `low` alerts.
3. **High** — a `critical` zone label is downgraded to `high` in the merged view, and non-zone critical alerts never wake a multi-day sleep.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/tools.md#Observations`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/runner-internals.md#Runner internals#Phase control and reflection`, `lat.md/simulation.md#Phase clock`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/providers.md#Fidelity and perturbation`, `lat.md/design-decisions.md#Hash order`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/agent-readiness.md#Extra audit prompt families`. Adjacent doc drift (not scored in this lens): `lat.md/tools.md#Observations` says "up to four" opportunities while `observe.ts#MAX_OBSERVED_OPPORTUNITIES` is 8.
