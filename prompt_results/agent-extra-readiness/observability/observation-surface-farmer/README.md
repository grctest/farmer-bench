# Observation-surface farmer — readiness audit index

Scope: one narrow systems lens — **does every actionable `Observation` slice appear, live, observable and correct on a fixed-seed run?** The audit adopts an AI agent playing a full 365-day season through the public tool surface (`--seed 1`, no live model provider). It checks tool exposure, the slice inventory, herd/crew readiness, pending inputs and cash flow, domain slices, enabling tools, caching, and 365-day observable evidence. It does **not** audit broad profitability, farm home life, succession, or unrelated tech trees.

Persona findings, in one line: the four suspected "dropped state" slices (`readiness`, `pendingInputs`, `cashFlow`, `domains`) **do** reach the seeded observation on all 1460 sampled phases — but the dedicated readiness slice is functionally blind (a 60-head herd starves to zero with `herdCare.due` always empty), several actionable records name no enabling tool, one named enabling tool is absent from the text prompt's 200-name tool list, and the prompt body cache can serve stale round budgets.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with `bun` (the project declares Bun ≥ 1.3.14). Every `bun` command was prefixed with `export PATH="/workspace/.tools:$PATH"` because the default `bun` is broken. Each probe used the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-01`. No live model provider was invoked. Probe scripts live in `/tmp/opencode/probe-observability-01/` and import the live `/workspace/farmer-bench/src` tree. No report value was hand-authored: every JSON value in this folder is from an executed command or probe. Concurrent external edits to `src/` were not observed during these runs; no `src/` file was modified.

Smoke verification (required by the operator):

```
export PATH="/workspace/.tools:$PATH"; export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-01
bun run farmbench smoke --seed 1
→ {"kind":"m0_noop_clock_smoke","seed":"1","phasesAdvanced":4,"finalClock":{"yearIndex":0,"day":2,"phase":"morning","ticks":4},"stateHash":"e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a"}
```

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | 4 phase advances, terminal `day 2 / morning / tick 4`; no scored run |
| Tool exposure + slice inventory | `bun /tmp/opencode/probe-observability-01/probe1.ts` | `get_observation` registered, phase `*`, available in 406 morning tools, invoke `ok:true` `code:OK`; keys include `readiness`,`pendingInputs`,`cashFlow`,`domains`,`opportunities`; `domains=[farm,livestock,machinery,storage]`; `opportunities.length=8`; `cashFlow.payableCents=54000` |
| Provider schema size | `bun -e "…exportToolSchemas()…"` | `get_observation` schema has **334** properties, `additionalProperties:false`, no `required` |
| Readiness / pending inputs / cash flow | `bun /tmp/opencode/probe-observability-01/probe2.ts` | seed-1 `hire_worker`→`obsCrewLen=1`; `order_input(seed-corn,10)`→`obsPendingInputs=[{productId:"seed-corn",quantity:10,dueDay:2,…}]`; neither slice has `enablingTool`; stressed `cashCents=-500000`→`critical:true` + high alert naming `project_cash_flow` |
| Cache freshness + prompt | `bun /tmp/opencode/probe-observability-01/probe3.ts` | same state/options→same object; 4 `end_phase` calls→new state, tick 0→4; full-window prompt `overflow:false` at 11,973 chars and contains all five slice names |
| Per-phase envelopes | `bun /tmp/opencode/probe-observability-01/probe5.ts` | day-1 phases serve 32-key observations; reflection phase rejects `get_observation` and `end_phase` with `PHASE_NOT_ALLOWED` |
| Herd-care detail | `bun /tmp/opencode/probe-observability-01/probe6.ts` | seed-1 `H-001` has `feedReserveKg=0`, `waterReserveL=0`, `careStatus().reasons=[]`, `herdCare.due=[]`, health 100→95.5→91→81.16, head 60→56→52→39 |
| Year-long herd outcome | `bun /tmp/opencode/probe-observability-01/probe7.ts` | start `60` head → final `0` head, `healthPct=0` at year boundary; `firstDue=null`, `firstHerdAlertInObservation=null`, first head loss `0:1:afternoon` |
| Full-year evidence (first pass) | `bun /tmp/opencode/probe-observability-01/probe4.ts` | flagged reflection-induced failures; superseded by probe4b |
| Full-year evidence (corrected) | `bun /tmp/opencode/probe-observability-01/probe4b.ts` | **1460/1460 observations `ok`**, zero failed calls, 1460 distinct phase coordinates; all five slices present in **1460/1460**; 15 notice codes, 2 deadline kinds and 2 alert categories without an enabling tool; 9 distinct opportunity ids over the year, max 8 per view; single domain set `farm,livestock,machinery,storage` |
| Enabling tool visibility | `bun /tmp/opencode/probe-observability-01/probe8.ts` | prompt lists exactly 200 tool names; 12 enabling tools named by the observation; `file_labour_compliance` named in a deadline but **missing** from the prompt tool list |
| Prompt body cache | `bun /tmp/opencode/probe-observability-01/probe9.ts` | body `rounds` stays `{used:0,left:5,max:5}` while header advances to `round 1/5` and `round 2/5`; `stale:true` |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — registration, dispatcher routing, seed-1 callability, provider schema.
2. [Slice inventory](02-slice-inventory.md) — every `Observation` field vs actionable `FarmState` fields.
3. [Readiness visibility](03-readiness-visibility.md) — herd and crew readiness from state to the agent.
4. [Pending inputs and cash flow](04-pending-inputs-and-cash-flow.md) — undelivered orders and the 14-day payable wall.
5. [Domain slices](05-domain-slices.md) — active domains and their observation coverage.
6. [Enabling tools](06-enabling-tools.md) — does each slice name the tool that can act on it?
7. [Caching](07-caching.md) — `cachedObservation` and the prompt body cache across phases/rounds.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and what actually settles.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `buildObservation` includes a starving herd in `readiness.herdCare` but leaves `due` empty because `careStatus` only emits reasons when a care ledger exists; at seed 1 the 60-head layer herd reaches 0 head with no care-due reason ever surfaced.
2. **High** — the `storage` active domain has no observation slice at all: `domains` names it but `Observation` carries no inventory/structure view, so a native tool caller must guess `get_inventory`.
3. **High** — `file_labour_compliance` is named as the enabling tool on a seed-1 deadline but is absent from the prompt's capped 200-name `Available tools:` line, so a text-only agent cannot call the tool the observation tells it to use.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/tools.md#Observations`, `lat.md/tools.md#Tool registry`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/runner-internals.md#Observation and result caching`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/simulation.md#Phase clock`, `lat.md/state-model.md#Active domains`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/livestock.md#Herds`, `lat.md/machinery-labor.md#Labor`, `lat.md/providers.md#Session loop`, `lat.md/agent-readiness.md#Agent readiness audits`.
