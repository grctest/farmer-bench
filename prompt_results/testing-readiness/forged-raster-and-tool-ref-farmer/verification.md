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
