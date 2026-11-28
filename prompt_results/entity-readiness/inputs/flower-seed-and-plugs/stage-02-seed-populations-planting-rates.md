# Stage — Seed populations and planting rates (flower_seed_and_plugs)

Population rows and per-unit rates are **now present** and resolve, but no flower variety rows exist and the population is not persisted into `createCropStand`.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Population bands | seed-populations.ts:168-177 (cut 30k–80k; sun-flower 12k–35k) | source-verified | present (fixed) |
| Per-unit rates | cut_flowers.json 45,000 seeds/ac; sunflower_flowers.json 18,000 seeds/ac | source-verified | present |
| Resolves | seedPopulationForCrop (224) returns planted/final (36,900 / 15,480) | source-verified | present |
| Stand consumer | createCropStand (phenology.ts:352) has no population input | source-verified | absent |
| Varieties | varieties.json 9 rows / 7 crops; engine 13 rows; flowers absent | source-verified | absent |

## End-to-end trace

- **Public tool/action:** `get_seed_population` read tool (w3-read-tools.ts:380).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** `seedRateSeedsPerAcre` returns seeds/ac directly; band check at plant order (:796-806).
- **Engine mutation:** No generic population persists into stand; canola-only `targetPlantsPerAcre`.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** Stand `populationFactor` only.
- **Observation:** Read tool discloses band/planted/final.
- **Ledger/NAV:** Seed expense once.

## Related findings

- F-02 (no flower varieties); F-03 (population has no stand consumer).

## Resolved / now-fixed since prior audit

**Resolved / now-fixed (source-verified):** (1) flower **seed** SKUs exist — `seed-cut_flowers` and `seed-sunflower_flowers` (seed.json, counted this re-run) — so the prompt's premise 'no flower seed SKUs' is stale; (2) flower **population rows now exist** — `SEED_POPULATION_BANDS.cut_flowers` (30k–80k) and `.sunflower_flowers` (12k–35k) at seed-populations.ts:168-177, and both crop JSONs publish `seeds/ac` rates with final-stand fractions, so `seedPopulationForCrop` resolves for both. The 'no population rows' portion of stale F-03 is closed; the stand-consumer portion remains open. (3) Flower crops are admitted by `CROP_IDS`/`FLOWER_CROP_IDS` (schemas.ts:68). Plug SKUs and flower varieties are still absent.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
