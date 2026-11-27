# Night-passes farmer — readiness audit index

Scope: one narrow systems lens — **do standing Night rules and nightly scheduler passes execute in order, with live, observable effects, through the public tool surface across a fixed-seed 365-day season?** The audit adopts an agent persona registering all five rule kinds, advancing into Night, reading the execution notices and work orders, buying capital automation, and walking a full year. It does not audit broad profitability, nutrient/market tech trees, or farmer home life and succession (out of scope per prompt §5).

## Probe setup

All observed results below come from real runs of the workspace tree with the repaired Bun (`export PATH="/workspace/.tools:$PATH"`, Bun 1.4.4) and the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-08`. No live model provider was invoked. Probe scripts are small TypeScript files under `/tmp/opencode/probe-operations-08/probes/` that import the live source by absolute path and drive `createRun → createSession → invokeTool / invokeBatch`; outputs were printed as JSON and are summarized here. No repository source, tests, or `lat.md/` files were modified.

| Probe | Command | Observed result |
|---|---|---|
| Environment / plumbing | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `finalClock {yearIndex:0,day:2,phase:"morning",ticks:4}` |
| Fixed-seed CLI year | `bun run farmbench run --seed 1` | exit 0, `steps:1460`, `finalHash:8a648f99…`, `navCents:19359296` |
| P1 — orientation + kinds + seam | `bun /tmp/.../probes/p1-rules.ts` | 427 tools; `get_observation` keys contain no standing-rule view; `get_automation_status` keys `["assets","profiles"]`; all 5 `set_automation` calls OK; `set_milking` → `VALIDATION_ERROR` with 5 allowed kinds |
| P1 — night notices | same run, after 3 × `end_phase` | 5 `AUTOMATION_EXECUTED` notices in documented rule order; 4 `no_execution_seam`; irrigation `above_threshold`; 0 `WO-AUTO` orders |
| P2 — irrigation proposal | `bun /tmp/.../probes/p2-capital.ts` | `triggerPct:100` → `WO-AUTO-AUTO-IRR-FORCE-0-1` `proposed`, `irrigate_run`, effect `{kind:"irrigate_field",mm:6}`; notice `needs_activation … call activate_work_order` |
| P2 — capital effects | same probe | `auto_feeder` + `security_camera` bought OK; herd feed reserve `0 → 96.845 kg`; both assets `conditionPct 99`; `AUTOMATION_FEED_DELIVERED`; security rule → notice only, no work order |
| P2 — duplicate-asset crash | same probe, two `security_camera` buys | 3rd `end_phase` **threw** `TypeError: state contains duplicate notice IDs` |
| P3 — phase-boundary trace | `PROBE_DAYS=3 bun /tmp/.../probes/p3-year.ts` | `CANONICAL_SYSTEM_ORDER` scheduler=3, finance=13; `runNightAutomations` fires rules on the night tick only; 3 day-failures 0 |
| P3 — observation after Night | same probe, `end_day` then `get_observation` | proposed `WO-AUTO` order visible with `enablingTool:"activate_work_order"`; `AUTOMATION_EXECUTED` notice visible with `enablingTool:"get_action_capacity"` |
| P3 — 365-day evidence | `PROBE_DAYS=365 bun /tmp/.../probes/p3-year.ts` | `ticks:1460`, 365 execution notices in state, `noticeCount:828`, only 37 automation notices in the last-100 observation window (days 329–365) |
| P3b — enabling tool | `bun /tmp/.../probes/p3-year-enable.ts` | `AUTOMATION_EXECUTED` notice carries `enablingTool:"get_action_capacity"` |
| P4 — continuous automation | `bun /tmp/.../probes/p4-continuous.ts` | with 0 standing rules, purchased `auto_feeder` still delivered feed (`0 → 96.845 kg`) and wore to 99% |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about standing rules and their kinds before Night.
2. [Rule kinds](02-rule-kinds.md) — is `AUTOMATION_RULE_KINDS` the complete set the engine processes?
3. [Night runner](03-night-runner.md) — does `runNightAutomations` fire every rule in documented order?
4. [Tick wiring](04-tick-wiring.md) — is the night runner wired at the correct phase boundary?
5. [Capital rules](05-capital-rules.md) — do capital automations produce real effects, not just notices?
6. [Scheduler passes](06-scheduler-passes.md) — do nightly scheduler passes run after standing rules, in order?
7. [Notice seam](07-notice-seam.md) — do most rule kinds emit `no_execution_seam` instead of proposing work orders?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year produce observable execution evidence?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — two same-kind automation assets emit identical effect-notice IDs and crash the Night tick (`state contains duplicate notice IDs`).
2. **High** — `robotic_milker` advertises `ruleKind: 'set_milking'`, which is not in `AUTOMATION_RULE_KINDS`; following the published profile yields `VALIDATION_ERROR`.
3. **High** — 4 of 5 standing rule kinds are advisory-only without a matched asset, and the `no_execution_seam` notice names neither the asset nor the enabling tool.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per prompt §1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read). Primary anchors: `lat.md/scheduler.md#Standing night automations` and `#Capital automation`, `lat.md/simulation.md#Phase clock` and `#Tick ordering`, `lat.md/finance-night.md#Night finance internals`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/state-seams.md#Manure and advanced systems`, `lat.md/invariants.md#Invariant hub`, `lat.md/agent-readiness.md#Agent readiness audits`, `lat.md/navigation.md#Simulation and state`.
