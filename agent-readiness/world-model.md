# World model, rulesets, clock, work orders, tool surface

This document records what the `lat.md/` docs say the world should be, then checks the code reality at the level that frames every later stage.

Intent: `lat.md/lat.md` is the index; `lat.md/architecture.md`, `lat.md/simulation.md`, `lat.md/tools.md`, `lat.md/scheduler.md`, and `lat.md/tool-catalog.md` are authoritative.

## World and opening state

**Intent.** A run is one farm over a 365-day crop year of four phases (`lat.md/glossary.md#Simulation terms`, `lat.md/core-primitives.md#Calendar`). `lat.md/state-model.md` describes a stable core plus optional seams, with explicit opening scenarios (`lat.md/state-model.md#Opening scenarios`).

**Reality (verified by `createRun({ seed: '1' })`).** Opening state for the default scenario:

- `$100,000` cash, `$50,000` operating line, NAV `$346,560` (`src/farmbench/engine/scenario.ts:27-29`).
- One 40-acre field `F-001`, one 60-head `layer` herd `H-001`, 10 machines (tractors, planter, combine, headers, truck, sprayer, tillage), 6 structures including a 1000-bushel `grain_bin_hopper`, and 4 inventory lots (diesel, layer ration, bedding, spare parts).
- The agent's opening observation exposes `fields`, `herds`, `cashFlow`, `finance`, `workOrders`, `notices`, `alerts`, `readiness`, but **not machine or structure ids** (`src/farmbench/engine/observe.ts#buildObservation`; verified keys). Those require explicit `get_machinery_status` / observation reads.

**Works:** the world is real and fully seeded. **Gap:** an agent must discover machine ids via a separate tool before it can dispatch any field work; the prompt's cheat sheet lists `machine_id` as an argument but never tells the agent where to get it.

## Rulesets `standard` and `realism_v1`

**Intent.** `standard` is the legacy whole-field/herd default with bit-identical hashes; `realism_v1` adds ≤6 zones/field, 1 m grid truth, and cohort/individual livestock detail, gated by `--ruleset realism_v1` with `--cellM` and `--livestock-detail` overrides. The two never share leaderboards (`README.md:11-15`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/spatial-realism.md`).

**Reality.** `parseRulesetId` rejects unknown rulesets and pins spatial defaults; `runTick` throws on system-set divergence (`src/farmbench/engine/run-config.ts#parseRulesetId`, `src/farmbench/engine/tick.ts#runTick`, cited in `lat.md/architecture.md:25`). Optional keys are absent (canonically omitted) in standard runs, so realism code cannot perturb standard hashes (`lat.md/design-decisions.md#Realism behind data presence`).

**Verdict:** works as designed and is well guarded. For an agent the impact is indirect — realism runs add paginated `get_zone_detail` / `get_grid_status` reads and LOD warnings, consuming scarce rounds. Nothing here blocks a standard-ruleset profitable year.

## Phase clock and round budgets

**Intent.** Four phases; morning/afternoon/evening are interactive with per-phase round limits; night is non-interactive with zero rounds; reads and `dry_run` remain callable at night, mutations are rejected (`lat.md/simulation.md#Phase clock`, `lat.md/tools.md#Agent tools`).

**Reality.** Budgets are morning 5 / afternoon 4 / evening 4 / night 0 / reflection 3 (`src/farmbench/engine/clock.ts:20-52`). The dispatcher enforces them and auto-advances the clock when a phase's rounds are exhausted (`src/farmbench/runner/dispatcher.ts:523-583, 665-676, 741-754`).

**Agent-hostile behaviors (verified):**

1. **Reads consume rounds.** Five separate morning read calls auto-close morning (I reproduced this: 5 reads moved the clock to afternoon). `end_phase`/`end_day` are the only tools exempt from charging (`dispatcher.ts:1126`, `:965-1002`). The docs never state this.
2. **`end_phase` is rejected during Reflection.** After day 1's evening→night cascade the session enters reflection, where only `get_memory`, `update_memory`, `end_day`, `reflect` are callable (verified: `providerToolsForSession` returns exactly those four). An agent that keeps calling `end_phase` gets `PHASE_NOT_ALLOWED` and is stuck until it calls `end_day`/`reflect` (`dispatcher.ts:384-394, 898-919`; prompt line at `src/farmbench/providers/prompt.ts:206-210` does mention this).
3. **Sleep is the only multi-day path** and is bounded/clamped (`lat.md/simulation.md#Sleep and multi-day advance`; `dispatcher.ts:606-618, 1086-1114`). Verified `end_phase({ wake_in_days: 5 })` advanced day 1→6 and reported `reflectionsSkipped: 5`, but the returned top-level `phase`/`day` still read the pre-sleep values (stale result payload) — the agent must re-observe.

**Fix:** exempt read-only tools from round charging (or raise morning budget) so sensing does not consume the action budget; make the reflection exit explicit in the tool result; return post-sleep clock values in the `end_phase` payload.

## Work orders

**Intent.** Work orders are the single mutation path for field/livestock operations: create, activate, schedule with crew/equipment/certification/daylight limits, advance, settle, carry over with bounded auto-cancel, and commit coverage/zones (`lat.md/scheduler.md`, `lat.md/tool-domains.md#Work-order tools`).

**Reality.** Creation → `active` → progress → `complete` → `applyCropWorkOrderCompletion` is real (`src/farmbench/engine/scheduler/work-orders.ts:779-797, 828-886, 1028-1041`; `src/farmbench/engine/scheduler/index.ts:1071-1102`). Two non-obvious requirements:

- A work order created without **both** `machine_id` and `operator` stays `proposed` and the scheduler never runs it. This is stated in the native tool descriptions (`src/farmbench/tools/registry/field-work.ts:78, 91, 104`) but not in the agent's text cheat sheet.
- An `active` order whose machine breaks down becomes `paused_operator` / `machine breakdown`. **Operator pauses are never auto-resumed** (`src/farmbench/engine/scheduler/carry-over.ts:359-364`); the agent must call `repair_machine` then `activate_work_order` (see stage 3). Stalled orders auto-cancel after 21 days (`carry-over.ts:20, 343-347`).

**Verdict:** functional but demanding. Full detail in [stage 3](stage-3-work-orders-and-labor.md).

## Public tool surface

**Intent.** One immutable registry declares every tool; the dispatcher decides what is allowed now; observations decide what the agent sees; every tool belongs to one domain group with a closed schema (`lat.md/tools.md#Tool registry`, `lat.md/tool-domains.md#Registry groups`, `lat.md/tool-catalog.md`).

**Reality (measured):** 359 registered tools, 0 duplicate names, 0 live placeholders, 359 exported schemas. Phase/state filtering yields **348 tools in a fresh morning**, rising to **356 after `hire_worker`** (8 labor/delegation tools unlock), and only **4 in reflection** — verified by running `providerToolsForSession`. The registry is assembled once from all domain arrays (`src/farmbench/tools/registry.ts:106-181, 330-376`) with duplicate detection at `:379-388`.

**Known surface defects:**

- Placeholder gating is vestigial: `PLACEHOLDER_TOOL_NAMES` is empty, so `providerVisibleTools()` and the prompt's placeholder filter are no-ops, while docs still describe live gating (`registry.ts:439-442, 485-489`; `src/farmbench/tools/registry/foundation.ts:445-453`, `advanced-systems.ts:1218-1240`).
- `renderToolSignatures` is exported but never called — dead code; the text prompt uses a hardcoded argument table instead (`src/farmbench/providers/prompt.ts:357-389`).
- `src/farmbench/tools/README.md:24-27` wrongly says `assign_task`/`configure_machine`/`pay_bonus` live in `foundation.ts`; they are in `labor.ts:466`, `machinery-configure.ts:18-28`, and `labor.ts`.
- `get_pesticide_storage` exists in `input-schema-fallbacks.json` but no such tool is registered.
- 20 mutation tools still expose only `action` to native callers through the `['action']` fallback (`registry.ts:223-236`), e.g. `terminate_intercrop` reads `fieldId` but advertises only `action` (`src/farmbench/tools/registry/intercropping.ts:73-85`).

**Fix:** remove dead placeholder/stub branches and stale keys, correct the README, promote `renderToolSignatures` (or delete it), and expand `TOOL_ARG_KEYS_BY_NAME` for the remaining operational mutations so native tool-callers can supply real arguments.
