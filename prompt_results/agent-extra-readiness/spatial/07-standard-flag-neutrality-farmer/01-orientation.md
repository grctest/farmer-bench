# Stage 1 — Orientation (under `--seed 1`)

Question: does the agent see the resolved ruleset and spatial config, and can it pass an explicit
spatial override through the public surface?

## Verdict

**Partially works.** The agent can *read* the resolved config, but cannot *pass* an explicit
spatial override through the public tool surface. The only live override entry is the runner /
embedding layer (`createRun({ spatial })` via `ScriptedRunOptions.spatial`).

## What works (source-verified)

- The resolved config is a persisted `FarmState` seam: `src/farmbench/engine/state/types.ts#FarmState`
  includes `runConfig?: RunConfigState` (line 516), whose `spatial` field is
  `src/farmbench/engine/state/advanced-systems-state.ts#SpatialConfig`
  (`cellM`, `zonesEnabled`, `gridEnabled`, lines 24–28) and `rulesetId: 'realism_v1'`.
- `src/farmbench/engine/facade.ts#createRun` (lines 146–228) resolves and stamps it via
  `resolveRunConfig` → `applyRunConfigToState` (line 196). Validation in
  `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRunConfig` (lines 484–530)
  accepts only `cellM ∈ {1,5,10}` and boolean flags, so the stamp is well-formed.
- A **read tool is live**: `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
  registers `get_run_config` (lines 203–210, order 135, phase `*`, no `placeholder: true`), and
  `runConfigReport` (lines 903–912) publishes `state.runConfig ?? null` plus difficulty,
  observability and perturbation provenance. Dispatch wiring is at line 1231–1232. The agent can
  therefore call `get_run_config` to see `rulesetId`, `spatial` and `livestock` before acting.
  **This is new since the prior audit** (which reported no such tool).
- An explicit override entry exists at the runner boundary:
  `src/farmbench/runner/scripted.ts#ScriptedRunOptions.spatial` (line 132) →
  `createScriptedFarmSession` → `createRun({ spatial: options.spatial })` (line 189). This is a
  live caller chain for the override path.
- The agent also sees the *effects* of realism in `buildObservation` — zone rows and grid
  readiness (`src/farmbench/engine/observe.ts`, lines 1082, 4418–4437) — and can call the
  read-only `get_grid_status` tool (`src/farmbench/tools/registry/grid.ts#gridToolEntries`).

## What is broken or missing for an AI agent

- **No public tool passes a spatial override.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  has no spatial-config argument; `src/farmbench/tools/input-schema-fallbacks.ts` contains no
  `spatial`/`cellM`/`gridEnabled`/`zonesEnabled` keys (grep: no matches). A provider-driven agent
  playing through the dispatcher cannot exercise the override path at all.
- **The CLI exposes no spatial switch.** `src/farmbench/cli/commands/run.ts#runRunCommand`
  (lines 31–54, 168+) binds `--years`, `--driver`, `--provider`, `--model` and four value-less
  strict switches (`--strict-lod`, `--shard-parity`, `--spray-standing-pricing`,
  `--variable-regime`) but no `--cellM` / `--zones` / `--grid`. This matches
  `lat.md/cli-and-operations.md#Run command` ("Ruleset, cell-size and livestock-detail switches
  are not exposed").
- `src/farmbench/runner/dispatcher.ts#createSession` (lines 409–453) takes `FarmRun`, capacity,
  persistence and `SessionOptions` — no spatial parameter. The agent's session inherits whatever
  the embedder chose at `createRun` time.
- `src/farmbench/engine/observe.ts#buildObservation` does not surface `runConfig` (grep: no
  matches). The agent must *know* to call `get_run_config`; there is no enabling-tool hint in the
  observation that points at it.

## Fix

- Document explicitly that spatial override is an **embedder / runner option**, not an agent tool
  (the current `RunConfigSelection` is an internal API).
- Keep `get_run_config` as the orientation tool and add an observation hint (an enabling-tool
  reference) so a text-only agent discovers it without reading source. Optionally add a narrow
  read-only `get_spatial_config` projection to make the spatial seam explicit.
- If an agent-facing override is ever intended, it must be a real, validated tool that reaches
  `createRun`; do not fake it by mutating `state.runConfig` post-hoc (the CLI currently mutates
  `runConfig` via `transformState` for strict flags at `cli/commands/run.ts:282–294`, which is a
  harness-only path).

## Evidence

**source-verified** — file/symbol pairs with live-caller chains above. Runtime behavior was not
re-probed (no dispatcher probe, no tests were run, per operator instruction).
