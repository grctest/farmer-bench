# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent running a 365-day season through public tools with `--seed 1`, completing zones of a field work order, watching the whole-field multiplier after each commit and retrying a completion to test idempotency.

## Probes actually executed
- `bun` (from `/workspace/.bun/bin/bun`) imported `engine/scheduler/zone-commit.ts` and ran a synthetic 4×25-acre till order at `--seed 1`-independent clock: factor composition, strict-reference idempotency and incomplete-zone throw were confirmed (see 02/04/06).
- No `--seed 1` dispatcher command was run for zone commits; standard runs have no zones, so this lens is only reachable under `realism_v1`. This is stated explicitly rather than implied.

## Settlement summary
Composition is real math, not cosmetic, on the exercised path; the agent-visible multiplier and spatial-health delta are absent.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
