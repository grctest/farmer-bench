# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward aligning hives to bloom windows and punish mowing blooming nectar?

**Status:** source-derived prediction; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Reward: `placementFactor` from bloom distance (`near_bloom_placement_factor = 1.15`, `apiary.json`), `bloomBonusForField` 1.25× on anthesis, `apiaryBloomActive` 1.0 vs 0.55 gap, all multiplied into nightly `nectarFlow` (`bees.ts:1052-1113`), then capped by `harvestCapacity` and sold at grade-adjusted catalog price.
- Punish: a cut within 45 days forces `0.3` dearth (`apiary-quality.ts:746,764-775`) and past 28 dearth ticks drains health/population (`bees.ts:1126-1135`); both reduce harvestable honey and future colony strength.
- No published bloom-calendar counterfactual appears in `lat.md/environmental-systems.md`.

**Verdict:** The calendar is not inert — it drives a 4.2× nectar spread and real colony health. The two agent-facing gaps are that a pure bloom crop cannot be mown through the tool (F1) and the cut window is unobserved (F2), so the "avoid mowing bloom" decision is hard to act on. Fix F1/F2, then add a `bloom_aligned` vs `bloom_ignorant` fixed-seed lens.

**Fix:** publish realized `nectarFlowKg` and `bloomBonus` per day in `get_apiary_quality` so the agent can attribute profit to alignment.
