# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**. Evidence is source-verified by file read and `grep`.

## Verified

- `get_grid_status` is registered `readOnly: true` and returns the unchanged state (`registry/grid.ts:136-142, 243-253`).
- Zone commits read order/field state and ignore any raster summary (`scheduler/zone-commit.ts:66-96`).
- Elevator pricing ignores caller marks and uses settled lot value/graded quote (`logistics.ts:1706-1719`).
- `validateRegisteredToolReference` rejects `UNKNOWN_TOOL` after install; the strict variant asserts installation (`enabling-tool-integrity.ts:58-85, 122-171`).

## Not verified / gaps

- The `sprayDepositCell` wiring (H1) was traced statically; the actual tissue-damage effect was not measured in a run.
- Whether the opening scenario enables the grid tick (requires `gridRef` and `zones`) was not checked against a real state; `gridTickEnabled` is the gate (`grid-tick.ts:328-332`).
- The reload nuance (L1) was reasoned from module-global state, not executed.

## rg queries used

- `get_grid_status|sprayDepositCell|validateRegisteredToolReference|UNKNOWN_TOOL` over `src/farmbench`
- `grid-tick|tickGrid|runGridTick|gridTick` over `src/farmbench`
- `UNKNOWN_TOOL|validateRegisteredToolReference|pass-through|installed` over `lat.md` (`*.md`)

## Evidence summary

| Item | Class |
| --- | --- |
| Grid summary read-only | source-verified |
| Engine-truth settlement | source-verified |
| Advisory-kernel contradiction (H1) | source-verified |
| Unknown-reference rejection | source-verified |
| Runtime behaviour | not re-probed |

## Enhancement pass

Re-verified against current source (no runtime, no `lat` CLI):

- **H1 live call:** `src/farmbench/engine/spatial/grid-tick.ts:785-794` calls `sprayDepositCell` and writes `layers.sprayDeposit`/`layers.damage01`; the caller is `src/farmbench/engine/agronomy.ts:2208`; the opt-in caller is `src/farmbench/engine/spatial/reserved-kernels.ts:109`.
- **Authority classification:** `src/farmbench/validity/authority-map.ts:103-108,160-168` classifies the symbol `advisory-with-caller` and lists it in `VERIFIED_LIVE_ENGINE_CALLS`; the rationale's line reference (`:712`) is stale (actual call at `:785`) - NEW-01.
- **Doc contradiction:** `lat.md/spatial-internals.md:13` says advisory-only; `lat.md/crops.md:21` documents the live path. H1 re-graded High -> Medium because the live wiring is corroborated as intended.
- **Tool-reference validation (L1):** `src/farmbench/engine/enabling-tool-integrity.ts:93,139-146,158-171`; boot assert `src/farmbench/runner/dispatcher.ts:384`; registry-construction assert `src/farmbench/tools/registry.ts:839`.
- **Unchanged stages:** `get_grid_status` is read-only and returns the same state (`src/farmbench/tools/registry/grid.ts:133-257`); zone commits read order/field state (`src/farmbench/engine/scheduler/zone-commit.ts:66-96`); elevator pricing ignores caller marks (`src/farmbench/tools/registry/logistics.ts:1706-1719`).

Not re-verified: the runtime magnitude of tissue damage, whether the opening scenario enables the grid tick, and hot-reload behaviour of the installed tool-name set (source-only reasoning).

Queries used: `sprayDepositCell|applyGridTickToState|gridTickEnabled`, `sprayDeposit`, `validateRegisteredToolReferenceStrict|assertRegisteredToolsInstalled|validateRegisteredToolReference\(` over `src/farmbench`; reads of `lat.md/spatial-internals.md`, `lat.md/crops.md`, `lat.md/scoring.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.

Evidence classes: every enhancement claim is source-verified; runtime was not re-probed.
