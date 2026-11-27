# Stage 6 — Flag effect

**Question:** does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only?

**Source-verified — export-only as a *named* risk; live only as a generic multiplier.** `src/farmbench/engine/info-network.ts` defines the private `KNOWLEDGE_FLAG_REDUCTION` table (lines 513-519: 0.15 resistance workshop, 0.25 grain rescue, 0.10 pesticide licence, 0.05 CDL renewal, 0.12 financial course). `#knowledgeFlagReduction` (lines 522-528) returns one of these; `#adjustedRiskRate` (lines 531-542) multiplies a base rate by `∏(1 − reduction)` for held flags.

**Caller trace:** `knowledgeFlagReduction` has no live production caller outside `info-network.ts` (only re-exports in `public/engine-misc.ts`/`public/engine.ts`). `adjustedRiskRate` has exactly one live caller: `src/farmbench/tools/registry/info-advice.ts:452`, where it is invoked as `adjustedRiskRate(1, info.knowledgeFlags ?? [])` and folded into `fidelityMultiplier`.

**Consequence:** the per-flag numbers do change `get_advice` fidelity, but they are **not applied to the risk they name**. A `resistance_management_workshop` flag does not touch pest resistance (`application-constraints.ts#resistanceFactorAfterSpray`); `grain_rescue_training` does not touch grain loss; `pesticide_licence` does not relax a label gate. Any held flag tightens every advice topic equally. So the documented "prices what better information removes" contract is only partly realized.

**Verdict:** the helper is not dead, but its effect is semantically wrong. **Fix:** wire each flag into its named authority (e.g. `adjustedRiskRate` on the resistance/labour-risk base in the purchase/sale path) or, at minimum, restrict each flag's multiplier to its matching advice topic instead of applying all flags to every read.
