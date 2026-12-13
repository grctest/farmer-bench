# Rabbit - verification record

## Setup

- Workspace `/workspace/farmer-bench` only; seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe, app run or model provider; no `bun test` or full check chain (batch rules).

## Evidence classes

- **source-verified** for stage claims and findings.
- **committed-artifact** for `lat.md` intent (`precision-agronomy.md:69-89`).
- **historical** for the older rabbit run, read as a lead before replacement.
- **runtime-probed**: none.

## Sources read

Design docs: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the four prompt-named docs absent from this checkout are noted in the goose verification and apply here).

Source: `src/farmbench/engine/wildlife.ts` (whole file), `pests.ts` (threshold/loss/settlement/alert helpers), `agronomy.ts` (`fieldPestQuality` and pest call sites), `phenology.ts` (quality product and season index), `crop-completion-harvest.ts`, `crop-valuation.ts`, `yield.ts`, `observe-alerts.ts`, `observe.ts`, `observe-views.ts`, `community.ts`, `state/field-state.ts`, `state/invariants-extra.ts`, `core/rng.ts`, `tools/registry.ts`, `tools/registry/wildlife.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.

## Checks and limits

Read-only source inspection and arithmetic; only this target folder was written. No runtime evidence. Economic figures are seed-independent bounds, not a seed run. No EIO encountered.
