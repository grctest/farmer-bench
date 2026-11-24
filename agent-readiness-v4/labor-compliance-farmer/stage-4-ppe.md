# Stage 4 — PPE (v4)

**Works now.** `buyPPE` (`src/farmbench/engine/labour-compliance.ts:274+`, tool at `src/farmbench/tools/registry/compliance.ts:831-856`) stocks real equipment and posts a balanced equipment/cash line. `ppeHazardFactor` (`:123-134`) returns 1 with no stock and the best profile factor otherwise (e.g. respirator 0.5), and the main worker Night injury roll applies it.

**Still-open (LC-5).** Stacking is a single `Math.min`, so four PPE items equal one respirator. PPE stock/factor is not in `get_safety_status` or observation, and the ergonomic and owner injury rolls do not apply the PPE multiplier (`src/farmbench/engine/labor-system.ts`). Source-verified, runtime not re-probed.

**Fix.** Document/change stacking, apply PPE to the ergonomic draw and add a missing-PPE alert naming `buy_ppe`; see `findings-and-fixes.md#LC-5`.
