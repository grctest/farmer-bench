# Stage 5 - Wear

Question: is cold-season wear genuinely multiplied rather than flat?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Wear is a real condition write.** `applyMachineWear` (`src/farmbench/engine/machinery.ts:301-330`) computes `wearPoints = min(5, hours * wearFactor * 0.1 * weatherMultiplier * (1 + overload))`, subtracts it from condition and recomputes resale through `withRecomputedResale`.
- **There is a named cold factor.** `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`) is applied when freezing, with `0.5` otherwise, times a fuel-quality uplift (`machinery-system.ts:454-456`).
- **Weather adds on top.** `weatherWearMultiplier` adds mud (2.5) and frozen-ground (1.6) multipliers and records `mudWorkHours`/`weatherWearDeltaPct` (`machinery.ts` `applyMachineWear`; `MUD_WEAR_MULTIPLIER`/`FROZEN_WEAR_MULTIPLIER` at `:195-201`).
- **Committed test coverage exists** for cold machinery paths (`tests/unit/engine/enh-diesel-grade.test.ts`, `tests/unit/engine/w8-environmental-readiness.test.ts`, `tests/unit/engine/machinery-09-gaps.test.ts`; not run here).

## What is broken or missing

1. **The applied cold factor is 8x the non-winter factor, not 4x.** `freezing ? 4 : 0.5` (`machinery-system.ts:454-456`) means a cold pass wears 8 times a normal pass; the constant's name (`COLD_WEAR_MULTIPLIER = 4`) and the docs describe 4x. Either the baseline should be 1 or the cold constant should be 2 for the named ratio to hold (CS-03).
2. **The cap flattens the multiplier for long passes.** `wearPoints` is capped at 5 per tick (`machinery.ts:308-311`), so at >= 12.5 hours at the cold factor the extra cold wear is invisible; the effective ratio depends on hours.
3. **The applied multiplier is persisted but not observable** (`appliedWearMultiplier`, `machinery-system.ts:506,531`), so the agent cannot verify the claim from the tool surface (CS-05).
4. **Frozen-ground field work is paused before this path runs** (`machinery-system.ts:283-310,331`), so the 4x field-work wear mostly requires an explicit `trafficOverride`; ordinary winter work never accrues it (CS-06).

## Fixes

- Make the ratio explicit: either `COLD_WEAR_MULTIPLIER = 8` (cold vs normal 0.5) with a renamed constant, or set the non-winter baseline to 1 and keep 4. Document the ratio in the constant's comment.
- Publish `appliedWearMultiplier` and the wear points in `get_machinery_status`.
- Reconsider the 5-point cap or apply the cold multiplier after the cap so the cold penalty is not silently bounded away.
