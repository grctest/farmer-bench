# Gate 7 — Recoverable at real cost (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Hive hire/placement: paid capacity action (`manage_bees`); improves open-bloom pollination only.
- Irrigation/N: public field-work actions; improve stand, cannot restore missed GDD.
- Re-seed: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Re-cool: `hold_flowers` into the `flower_cooler`; resolves `COOLER_FULL_CODE` only by making capacity.
- Cooler build/repair: `build_structure` with `flower_cooler` (`FLOWER_COOLER_BUILD_SPEC`, `src/farmbench/engine/infrastructure-assets.ts`).
- Cull disposal: `disposeFlowerLot` charges `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25` (`flower-enterprise.ts:49,680`), once.
- Recovery never restores full grade for free.

Evidence: source-verified.
