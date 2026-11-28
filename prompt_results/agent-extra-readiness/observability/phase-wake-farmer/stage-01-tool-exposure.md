# Stage 1 — Tool exposure

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — sleep tool exposed and callable..

## What works
- `sleep`/`end_phase` (name `end_phase`, description includes `wake_in_days` and `interrupt`) is implemented in `src/farmbench/tools/registry/clock.ts` and registered via `TOOL_REGISTRY`.
- Runtime probe: `end_phase` with `wake_in_days: 3, interrupt: 'none'` returned `code: OK` from the seeded session.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/clock.ts` (tool definition at 20, invoke at 55–106).
- runtime-probed: `--seed 1` `end_phase` OK with sleep args.

## Stage verdict
PASS — sleep tool exposed and callable.
