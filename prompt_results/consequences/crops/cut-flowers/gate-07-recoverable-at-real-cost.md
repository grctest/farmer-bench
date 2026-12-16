# Gate 7 — Recoverable at real cost (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Irrigation/N: public field-work actions; they improve the stand but cannot restore GDD already missed.
- Hive: paid capacity action (`manage_bees`) that raises pollination only for open bloom.
- Re-seed: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Re-cool: `hold_flowers` into the `flower_cooler`; a full cooler must be resolved (sell/dispose/expand) first.
- Cooler build/repair: `build_structure` with `flower_cooler` (`FLOWER_COOLER_BUILD_SPEC`, `src/farmbench/engine/infrastructure-assets.ts`) is a real capital cost.
- Cull disposal: `disposeFlowerLot` charges `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25` (`flower-enterprise.ts:49,680`), once.
- Recovery never restores full grade for free.

Evidence: source-verified.
