# Stage 6 — Capacity and buffer

See [README.md](README.md). This stage asks whether protection capacity limits and the structural buffer are real, bounded, and effective.

## What works

- `protected-cultivation.ts#frostBufferC` (`:92-96`) returns a real, bounded per-structure buffer (`FROST_BUFFER_C`); it is credited into both the kill gate (`agronomy.ts:1055-1057`) and the planting gate (`registry-work-order-planting.ts:798-802`). Guard buffer adds +3 °C (`water-operations.ts:23`).
- `buildProtectedStructure` (`protected-cultivation.ts:140+`) is a priced, NAV-bearing mutation; `MAX_PROTECTED_STRUCTURES = 20` (`:58`) is validated at `src/farmbench/engine/state/invariants-extra.ts:151-152`.
- The grade settlement haircut and the kill gate both respond to protection, so the buffer is effective where it is consulted.

## What is broken / missing for an agent

1. **No user-facing arming capacity.** `frostArms` is unbounded in `armFrostProtection` (`water-operations.ts:161`); only `invariants-extra.ts:916` rejects `frostArms.length > 24`, so a 25th arm fails as an invariant crash rather than a `RECORD_CAP_EXCEEDED` rejection. No capacity number appears in `Observation.capacity` (`observe-views.ts`).
2. **Structure cap is invariant-only.** `MAX_PROTECTED_STRUCTURES` is not checked in `buildProtectedStructure` (`protected-cultivation.ts:140-200`), so a 21st structure writes invalid state and crashes the next tick.
3. **Yield uplift is clipped.** `protectedYieldFactor` returns 1.06–1.35 (`protected-cultivation.ts:126-131`) but is multiplied into `physicalQualityRaw` and then clamped to [0,1] at `agronomy.ts:1000-1003`; when quality is already near 1 the advertised uplift is cosmetic.
4. `frostArms` survive as records but the agent cannot see them in the compact observation (stage 1).

## How to fix

- Add `MAX_FROST_ARMS_PER_NIGHT` checked in `armFrostProtection` with a `domain rejection` carrying `enablingTool`, and surface capacity in `Observation.capacity`.
- Validate `MAX_PROTECTED_STRUCTURES` inside `buildProtectedStructure` (return a rejection, not an invariant crash).
- Apply the protected yield multiplier after the physical-quality clamp (or as a separate yield factor in harvest settlement) so it is not clipped away.
