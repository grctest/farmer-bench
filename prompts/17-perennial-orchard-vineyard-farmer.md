# Prompt: The perennial orchard / vineyard farmer (long-horizon boundary test)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a perennial block farmer** establishing apples, grapes, peaches, or cherries. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is deliberately a boundary test: the docs say a block whose payback exceeds the 365-day scored horizon is flagged by the status tool, so the question is whether the loop is functional *within* one season or is a structural dead end.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Orchard and perennial husbandry, Crop quality and rotation memory, Precision imagery.
- `lat.md/crop-operations.md` — Valuation and moisture (perennial stand value), Quality grading, Hauling and storage.
- `lat.md/land-water.md` — Parcels/ownership; `lat.md/enterprise-economics.md` — soil grading, varieties, insurance.
- `lat.md/scoring.md` — NAV and terminal outcomes; `lat.md/tool-catalog.md` — perennial-block tools.
- `lat.md/season-workflows.md` — horizon and scoring comparability.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an orchard enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this orchard and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent establishes a priced block with a training system, prunes and thins in the published windows, records yield, reads years-to-bearing and payback flags, and tries to convert any bearing crop into cash or NAV before day 365. It does not run annual row crops, livestock, bees, or greenhouses except where a block prerequisite requires them.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_perennial_status`, `get_field_status`, `get_crop_guide`; are bearing year, payback flag, and overdue-care alerts visible before capital is committed?
2. **Establishment** — `establish_perennial_block`, profile choice, training system, capital posting and NAV effect; does the field become a block and stop behaving like an annual crop?
3. **Annual care** — `prune_perennial_block`, `thin_perennial_fruit` in their windows, paid and bounded; what happens if the agent misses the window?
4. **Yield path** — `recordBlockYield` and `perennialBlockFactor` (juvenile age, pruning, crop load, biennial bearing); does quality actually change?
5. **Monetization** — is there any tool that turns recorded block yield into an inventory lot, a sale, or recognized NAV inside 365 days, or is `perennialStandValueCents` the only payoff?
6. **Exit** — can a block be removed/sold, and is the sunk capital recoverable before the horizon ends?
7. **Profit** — does a fixed-seed 365-day orchard year produce any positive cash or NAV return, and does the status tool correctly say the payback exceeds the horizon?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/perennial-blocks.ts` (`PERENNIAL_PROFILES`, `establishBlock`, `pruneBlock`, `thinFruit`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockAlerts`) and `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` — registration, schemas, phase gating, window enforcement.
- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` — whether stand value is actually counted and whether it can outweigh establishment cost within a season.
- `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/catalog/...` — orchard ids stay out of the annual crop catalog as documented, and no catalog-validated planting path can be tricked into planting them.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/tools/registry/markets.ts` — is there a real harvest/sale seam for orchard fruit, or a dead end after `recordBlockYield`?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — payback warnings and care windows reach the agent in time.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit annual agronomy, livestock, or marketing depth except where a perennial block interacts with them. Deliberate long-payback dead ends are a finding to report, not something to fix by changing the scoring horizon.

## 6. Deliverables

Create a new folder named `agent-readiness/perennial-orchard-vineyard-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
