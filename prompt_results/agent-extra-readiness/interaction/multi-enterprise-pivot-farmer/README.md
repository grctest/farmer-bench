# Multi-enterprise pivot farmer — readiness audit index

Scope: one narrow systems lens — **does a seeded mid-season pivot into livestock, bees, machinery and land grow active domains without changing the tick-system set, while the whole-farm plan re-baselines cleanly and stays queryable?** The audit drives a 365-day `--seed 1` season through the public dispatcher (`createRun` → `createSession` → `invokeTool`), files a plan, executes four concrete purchases, files an amended plan, and checks domain growth, system-set invariance, state invariants and settlement. It does not audit broad profitability, succession/home life, unrelated tech trees, or any generic enterprise-activation tool (none exists — only concrete purchases were driven). No live model provider was invoked.

## Probe setup

All observed results below are from real command/probe runs; none were hand-authored. Working Bun was forced with `export PATH="/workspace/.tools:$PATH"` (the default `bun` is broken). Every probe used the isolated data directory `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-08/data`. Probe scripts live **outside** the workspace in `/tmp/opencode/probe-interaction-08/` (with a `node_modules` symlink to the repaired repo modules), so no code, tests, `lat.md/` or `src/` file was created or modified by this audit. No transient parse failures from external `src/` edits were observed, so no tree mirroring was needed. No commit was made.

| Probe | Command actually run | Observed result |
|---|---|---|
| Environment verify | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, final clock `{yearIndex:0,day:2,phase:"morning",ticks:4}` |
| Main end-to-end pivot | `bun /tmp/opencode/probe-interaction-08/probe.ts` (createRun seed 1 → record plan day 1 → `advance_one_day` to day 180 → `buy_livestock`, `manage_bees establish`, `buy_machine`, `buy_land` → `record_farm_plan amend:true` → `advance_one_day` to year end) | all four purchases `ok:true`; domains `[farm, livestock, machinery, storage]` → `[farm, livestock, apiary, bees, machinery, storage]`; plan `FARMPLAN-0-2` supersedes `FARMPLAN-0-1`; 1460 ticks, no bankruptcy; invariants + domain capabilities `ok`; `assertSameSystemSet` held at every checkpoint; two identical pivot runs produced identical hashes `fcb504b8…` |
| Land affordability | `bun /tmp/opencode/probe-interaction-08/land-probe.ts` | `crp_ready_strip_35` 35 ac, $6,300,000 + $126,000 closing = $6,426,000 → `buy_land ok:true`, new field `F-002`; `river_bottom_80` $41,600,000 → `INSUFFICIENT_FUNDS`; domains unchanged after successful land purchase |
| Plan → credit decision | `bun /tmp/opencode/probe-interaction-08/credit-probe.ts` | `request_credit government_direct` before plan: `CREDIT_DENIED / FILING_REQUIRED`; after `record_farm_plan`: approved, `loanId: CREDIT-government_direct-CRD-0-1-1`, `rateBps: 538`; `get_credit_status` with caller `farmPlanFiled:false` still returns denied |
| Opportunity rotation | `bun /tmp/opencode/probe-interaction-08/opportunities-probe.ts` | before pivot first ids `[poultry, crop, livestock_processing, herd]`; after bees established `[bees, poultry, crop, livestock_processing]`; observation slice length 8 |
| Text-prompt reachability | `bun /tmp/opencode/probe-interaction-08/prompt-probe.ts` (`buildDayPrompt`) | before pivot `manage_bees` **absent**, `get_farm_plan_status`/`get_farm_plan_variance` **absent**; after pivot `manage_bees` present; `buy_livestock`, `buy_machine`, `buy_land`, `record_farm_plan` present throughout |
| Registry indices | `bun /tmp/opencode/probe-interaction-08/tool-order-probe.ts` | 410 provider-visible tools; `buy_land` 92, `buy_machine` 135, `buy_livestock` 232, `manage_bees` 245, `record_farm_plan` 300, plan query tools 301–302; text slice cap is 200 (`MAX_PROMPT_TOOL_NAMES`) |
| Code trace (read-only) | `grep`/`glob`/`read` of `active-domains.ts`, `tick.ts`, `facade.ts`, `farm-plan.ts`, `observe.ts`, `registry/*`, `prompt.ts`, `profit-opportunities.ts` | live caller chains recorded in stage docs and `findings-and-fixes.md` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about active domains, capabilities and the farm plan before the pivot.
2. [Plan baseline](02-plan-baseline.md) — whether the first whole-farm plan persists as a real, queryable baseline.
3. [Pivot via real tools](03-pivot-via-real-tools.md) — `buy_livestock`, `manage_bees establish`, `buy_machine`, `buy_land` routing and state mutation.
4. [Domain growth](04-domain-growth.md) — `activeDomains` and `domainCapabilityMap` before/after the pivot.
5. [System-set invariance](05-system-set-invariance.md) — `assertSameSystemSet` on the live tick path.
6. [State validity](06-state-validity.md) — invariant checks before, during and after the pivot.
7. [Re-baselining](07-re-baselining.md) — second same-year plan superseding the first as queryable baseline.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `manage_bees` (the bee-establish entry point) is absent from the text tool-name slice until *after* a colony exists; `profit-opportunities.ts#opportunityRelevance` returns 0 for `bees` when `apiary.length === 0`, so the discoverability lever that would advertise the tool is suppressed exactly when needed.
2. **High** — `buy_land` posts real cash/land/field state, but neither `activeDomains` nor `domainCapabilityMap` has a land entry; a successful land purchase on seed 1 leaves the domain set unchanged (`hasLandDomain: false`).
3. **High** — re-baselining works through the dispatcher (`amend:true` → `supersedes`/`revision`), but `get_farm_plan_status` / `get_farm_plan_variance` are beyond the 200-name text prompt cut and the provider cheat-sheet lists only two `record_farm_plan` arguments, so a text-only caller cannot discover how to file or verify the revised baseline.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Primary anchors: `lat.md/runner-scripts.md#Whole-farm planning and budgeting`, `lat.md/state-model.md#Active domains`, `lat.md/simulation.md#Tick ordering`, `lat.md/design-decisions.md#Comparability contracts`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-plumbing.md#Bees and apiary`, `lat.md/agent-readiness.md#Adaptive strategy-switching farmer`, `lat.md/engine-support.md#Effects and commands`, `lat.md/invariants.md#Invariant hub`, `lat.md/glossary.md#Simulation terms`.

## Validation note

`lat check` was attempted via the provided check tool and returned `Check failed` with no detail surface; no `lat` CLI is installed in this environment. Because this audit did not modify `lat.md/`, `src/`, `tests/` or any code, that failure is a pre-existing environment/baseline condition, not introduced here.
