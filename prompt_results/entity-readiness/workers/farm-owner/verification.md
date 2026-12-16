# Verification - farm owner

## Record

- Seed: `farmbench-audit-owner-01` (proposed; no run executed).
- Ruleset: `standard`.
- Opening scenario: default home-place farm, no hired workers.
- Horizon: 365 days / four-phase clock.

## What was checked

- All cited `src/farmbench/...ts#symbol` references in the prompt were resolved against the current tree (file exists, symbol exists).
- Source-first reading of `src/farmbench/engine/labor.ts`, `src/farmbench/engine/delegation.ts` hierarchy block, `src/farmbench/engine/scheduler/capacity.ts` owner/capacity block, `src/farmbench/engine/scheduler/index.ts` owner qualification and Night band, `src/farmbench/engine/wellbeing-system.ts`, `src/farmbench/engine/labor-system.ts` owner settlement, plus `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/scheduler.md`.

## What was NOT checked

- No `bun test`, no full check chain, no live model provider.
- No fixed-seed dispatcher probe: runtime behavior is marked not re-probed.
- No economics run; profitability not inferred.

## Evidence classes used

source-verified (all findings); committed-artifact and runtime-probed: none.
