# Crow - verification record

## Setup

- Workspace `/workspace/farmer-bench` only; seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe, app run or model provider; no `bun test` or full check chain (batch rules).

## Evidence classes

- **source-verified** for every stage claim and finding.
- **committed-artifact** for documented intent in `lat.md` (`precision-agronomy.md:69-89`, `crops.md`).
- **historical** for the older crow run, read only as a lead before replacement.
- **runtime-probed**: none.

## Sources read

Design docs: all non-test Markdown directly under `lat.md/` (plus root `README.md`, `CHANGELOG.md`); the four docs named by the prompt that do not exist in this checkout are noted in the goose verification and apply here too.

Source: `src/farmbench/engine/wildlife.ts` (whole file), `pests.ts` (threshold/loss/settlement/alert helpers), `agronomy.ts` (`fieldPestQuality`, pest pressure call sites), `phenology.ts` (quality product and season index), `crop-completion-harvest.ts` (pest and bird settlement), `observe-alerts.ts`, `observe.ts`, `observe-views.ts`, `community.ts`, `state/field-state.ts`, `state/invariants-extra.ts`, `core/rng.ts`, `tools/registry.ts`, `tools/registry/wildlife.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.

## Checks and limits

Read-only inspection and arithmetic only; nothing outside the target folder was written. No runtime evidence: dispatcher admission, ledger effects and a 365-day loop are source arguments, not observations. The economic figures are seed-independent bounds, not a seed run. No EIO encountered.
