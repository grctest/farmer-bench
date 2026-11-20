# Agent readiness — FarmBench operational loop

This folder is a **readiness audit**: it maps what an AI agent must actually do to run a 365-day farm for profit, compares the documented intent to the shipped code, and records what works, what is broken or missing, and how to fix it.

Scope: agentic farming operations only (world/clock, tools, acquisition, crew/delegation, crops, animals, storage, sales, profit). Owner home life, injury recovery, succession, and estate transfer are out of scope; see `lat.md/community-welfare.md#Succession` and `lat.md/community-welfare.md#Owner wellbeing` for those.

## Method and sources

1. Read every non-test `lat.md/*.md` doc and the root `README.md` first, to establish intended behavior. The test specs under `lat.md/tests/` and the `plans/` and `deferred/` folders were deliberately not read.
2. Traced the same loop through `src/farmbench/**`, `scripts/**`, `catalog/data/**`, `docs/reference/**`, and the tool inventory test `tests/unit/tools/registry-inventory.test.ts`.
3. Re-verified every "Broken / missing" claim against the cited source for this pass — see "Verification status" in `07-cross-cutting-gaps-and-fix-plan.md` for exactly what was read. Registry counts that required execution (Bun is not installed in this shell) are labeled as audit figures.

## Headline verdict

The farming machinery is **real and end-to-end wired**, but the benchmark is **not yet reliably playable for profit by an agent**, for three distinct reasons:

- **Discoverability defects.** The agronomic loop only executes if the agent passes `machine_id` **and** `operator`, but the prompt's core-tool cheat sheet omits both (`src/farmbench/providers/prompt.ts:94-108`). Following the prompt produces a `proposed` work order that the scheduler never runs (`src/farmbench/engine/scheduler/index.ts:252-259`).
- **Tool-schema defects.** ~22% of tools expose only `{"action": ...}` to native tool-callers (`src/farmbench/tools/registry.ts:221-225`), two finance tools advertise a `dry_run` flag the dispatcher rejects, and `irrigate_field` rejects its own documented aliases (`src/farmbench/tools/registry.ts:256`).
- **Uncalibrated economics.** The published 365-day scripted baseline is profitable on 1 of 3 fixed seeds (`docs/reference/scripted-year-baseline.json:14-44`), and the README explicitly calls the result "evidence, not a profitability claim" (`README.md:3-7`). Yield, quality, and cost factors are provisional throughout the engine and catalogs.

There are **no missing core capabilities**: all 359 registered tools have reachable handlers, there are no duplicate names, no live `NOT_IMPLEMENTED` placeholders, and no chicken-and-egg gates (enablers `hire_worker` and `buy_livestock` exist and are ungated). The failures are in **exposure, ergonomics, activation, and calibration**, not in the absence of tools.

## Documents

| Doc | Stage / topic |
|---|---|
| `01-world-clock-and-tools.md` | World model, `standard` vs `realism_v1`, phase clock, tool registry/dispatcher, observation and memory |
| `02-acquisition.md` | Seeds/inputs, equipment, land, animals — acquiring the means of production |
| `03-hiring-and-delegation.md` | Hiring crew, assigning tasks, supervising and delegating work orders |
| `04-crop-lifecycle.md` | Work orders → planting → tending → growth → harvest |
| `05-livestock.md` | Herds, daily care, products, and sales |
| `06-storage-sales-profit.md` | Storage, drying, hauling, sales channels, finance and whether profit is achievable |
| `07-cross-cutting-gaps-and-fix-plan.md` | Consolidated gap list with severity, exact file:line targets, and a prioritized fix plan |

## Severity summary

| Severity | Issue | Primary citation |
|---|---|---|
| High | Core-tool cheat sheet omits machine/operator needed to activate work orders | `src/farmbench/providers/prompt.ts:94-108`, `src/farmbench/tools/registry-work-orders.ts:1322-1361` |
| High | Proposals that are never activated are invisible to the scheduler | `src/farmbench/engine/scheduler/index.ts:252-259`, `src/farmbench/engine/scheduler/work-orders.ts:380` |
| High — 24 fixed, 54 remain | Provider schemas exposed only `action` for 78 tools | `src/farmbench/tools/registry.ts:221-225`, `src/farmbench/tools/input-schema-fallbacks.json` |
| High | Reference driver profitable on 1 of 3 seeds; economics provisional | `docs/reference/scripted-year-baseline.json:14-44`, `README.md:3-7` |
| Medium — fixed | `dry_run` advertised but rejected on two finance tools | `src/farmbench/tools/registry/finance.ts:734-747,784-797` |
| Medium — fixed | `sell_spot` graded one lot and consumed another | `src/farmbench/tools/registry/markets.ts:242-254,384-402` |
| Medium | Night automation irrigation only proposes an order; it never self-executes | `src/farmbench/engine/automation.ts:128-144`, `src/farmbench/engine/scheduler/index.ts:252-259` |
| Low | Dead `NOT_IMPLEMENTED` branches and stale comments | `src/farmbench/tools/registry/foundation.ts:445-453`, `src/farmbench/tools/registry.ts:98-103` |
| Low | `lat check` currently fails with no diagnostic; Bun not available in this shell | `lat check` → "Check failed"; `bun: command not found` |

## Implementation status

P0 fixes are implemented: the prompt cheat sheet carries `machine_id`/`operator` and the evening-only note, crop-work results carry `workOrderStatus`/`enablingTool` and preserve failed proposals, and the dispatcher blocks night mutations. This pass adds the P1 tool-surface batch: `dry_run` declared on both finance schemas, `irrigate_field` aliases accepted, `sell_spot` settling the graded lot, fallback-map entries for 24 high-impact tools with re-synced reference docs and a regression test, proposed-order alerts in the observation, and corrected comments (placeholder fallbacks deliberately kept as future-unwired scaffolding). Open: 54 remaining action-only tools, herd/crew briefing consolidation, calibration, oracle driver. `07-cross-cutting-gaps-and-fix-plan.md` carries per-item status.

## Reading convention

Every claim below cites `path:line` for source and `lat.md/file.md#Section` for design intent. "Works" means the code path exists and mutates state as described; it does **not** mean the published benchmark demonstrates a profit. "Broken" means verified by reading code, not inferred from documentation.
