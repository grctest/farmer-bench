# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season show the cap-driven fallback and held invariants in settled coverage state, or is it cosmetic?

## Persona framing
AI agent creating large coverage work orders, pushing past the RLE run cap and cell cap, reading the fallback note, and checking coverage invariants while varying resolution.

## Probes executed in this run
- **source-verified only** for cap boundaries: RUN_CAP=512, CELL_CAP=100_000, MAX_COVERAGE_COLS=100_000, fixed permille note text, live `onNote` sink at `scheduler/index.ts:954-966`, and tick-level invariant assertion via `invariants.ts:154-163`.
- **runtime-probed (shared harness):** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → `get_action_capacity` → `OK`; `get_grid_status` advertised, which the agent can use to read grid geometry/coverage state.
- No over-cap work order was submitted in this run, so cap-triggered fallback was not directly observed at runtime.

## Settlement summary
Fallback is cap-driven, resolution-independent, and wired to the live effect stream. The cell-cap caller now emits a note for the cells-over-cap case; invariants are enforced each tick. Remaining gaps are the silent null for cols/non-standard cellM and the lack of a structured cap-trigger field/readout.

## What remains unverified
No live model provider was invoked. No 365-day replay or >512-run/>100k-cell order was executed for this lens. Where a stage lists no probe, it is source-verified only.
