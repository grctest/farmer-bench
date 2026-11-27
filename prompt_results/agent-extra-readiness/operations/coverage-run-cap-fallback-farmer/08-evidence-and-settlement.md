# 12 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent creating large coverage work orders, pushing rasterization past the RLE run cap and cell cap, reading the fallback note and checking coverage invariants, varying resolution to confirm the permille fallback is cap-driven rather than resolution-driven.

## Probes actually executed
- No dispatcher/script probe was executed for this prompt; all conclusions are source-verified with live-caller chains (`advanceWorkOrder` → rasterize/encode/assert, scheduler sink → `WORK_ORDER_MASK_FALLBACK` effect).
- Cap-boundary values were read directly: RUN_CAP=512, CELL_CAP=100_000, MAX_COVERAGE_COLS=100_000, note text permille-based.

## Settlement summary
Fallback is cap-driven and agent-visible for the run cap; the cell-cap null and commit-time invariant assertion are the two gaps.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
