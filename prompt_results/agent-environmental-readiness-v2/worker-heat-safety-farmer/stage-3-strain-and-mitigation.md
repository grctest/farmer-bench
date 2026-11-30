# Stage 3 — Strain and mitigation

Purpose: check repetitive work and PPE/certification change real rates. **Verdict: working with calibration gap L3**

## Design intent

`lat.md/environmental-systems.md#Worker safety` (certified halving, PPE clamp). [committed-artifact]

## Source verification

- `safety-system.ts:20-39` `ERGONOMIC_HOURS_THRESHOLD = 6`, mitigation `ppeFactor * (certified ? 0.75 : 1)`, cap 0.002.
- `safety.ts:6-16` `certifiedRateMultiplier = 0.5` used by `applyCertifiedDiscount`.
- `labor-system.ts:193-216` rolls ergonomic injury with the same helper.

## Runtime probe

- (8h, fatigue 50, PPE 0.5): uncertified 0.00012, certified 0.00009; 5h -> 0. [runtime-probed]

## What works

Repetitive hours beyond six, fatigue and PPE all move a seeded strain roll that can injure a worker and lose labour days.

## What is broken or missing for an AI agent

Certified mitigation is 0.75 for strain while docs say 0.5 (L3).

## How to fix

Use `certifiedRateMultiplier` for strain or publish both constants (L3).

## Evidence

[source-verified] + [runtime-probed] + [committed-artifact].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Strain and PPE mitigation are live; certified mitigation 0.75 not 0.5 (Low) remains open.
