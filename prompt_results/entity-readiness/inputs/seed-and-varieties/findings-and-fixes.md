# Findings and fixes — Seed and varieties (renewed analysis, 2026-11-30 current-source trace)

Scope: only Seed and varieties. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### F-02 — Medium — Medium — Population not fully persisted into stand (Medium)

Plant-order computes `effectiveSeedsPerAcre` and warns out-of-band (registry-work-order-planting.ts:793-809) and a public read tool reports band/planted/final stand (registry/w3-read-tools.ts:350-392), but the persisted `CropStand` stores only `populationFactor` and a canola-only `targetPlantsPerAcre` (crop-completion.ts:965-968; phenology.ts:164,186). The catalog population row does not fully reach stand state. **Evidence: source-verified.** Previously High; downgraded to Medium and marked partially resolved.
- **Fix.** Thread a generic planted/final population into `CropStandInput` (phenology.ts:261) at crop-completion.ts:965 and crop-zones.ts:506, and use it in emergence/yield.
- **Positive regression.** Two rates produce distinct persisted stand populations and yields.
- **Negative regression.** Out-of-band rates are rejected or visibly discounted rather than warned only.

### F-03 — Medium — Medium — `realism/seed_skus.json` is a stub (Medium)

The file carries one boolean rule (`seed_skus_rule_1`, value true) and no SKU rows; it is not a live population authority. **Evidence: source-verified.**
- **Fix.** Populate it with the 17 SKUs and validated populations, or delete it if it is not an authority.
- **Positive regression.** Loader rejects a catalog SKU absent from the realism table.
- **Negative regression.** No silent fallback to a default population.

### F-04 — Medium — Medium — Variety coverage incomplete (Medium)

`CROP_IDS` (catalog/schemas.ts:43) has 17 entries. Union of engine `VARIETIES` and catalog `varieties.json` leaves `pumpkin`, `dry_bean`, `barley`, `sugar_beet` and `cover_mix` with no variety row. **Evidence: source-verified.** The historical "flower crops have no variety" portion is closed (catalog now has two rows each for `cut_flowers` and `sunflower_flowers`).
- **Fix.** Add at least one catalog and one engine variety per `CROP_IDS` entry, or publish the uncovered set in `provenanceGaps`.
- **Positive regression.** `rankVarietiesCanonical` returns a row for every crop.
- **Negative regression.** Uncovered crops disclose the gap instead of an empty list.

### F-01 — Low — Low — Prompt catalog counts stale (Low)

`seed.json` contains **17** `seed-*` SKUs, not 15 (extras: `seed-cut_flowers`, `seed-sunflower_flowers`). `varieties.json` contains **13** variety rows, not nine, and engine `VARIETIES` has 13 rows. **Evidence: source-verified by direct count.**
- **Fix.** Update the prompt/design note to 17 SKUs and 13 catalog variety ids; list the two flower SKUs.
- **Positive regression.** Catalog lint reports 17 seed products and 13 variety rows.
- **Negative regression.** No SKU/variety silently dropped from a count assertion.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Flower variety coverage | previously reported | flower variety rows now exist in catalog and engine and the plant-order warning/read tool is live (`registry-work-order-planting.ts`); `VERNALIZATION_REQUIRED_CHILLING_HOURS`/`stageForStandGdd` (`phenology.ts`) are the current stand authorities | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Low | OPEN — Low — Prompt catalog counts stale (Low) |
| F-02 | Medium | OPEN — Medium — Population not fully persisted into stand (Medium) |
| F-03 | Medium | OPEN — Medium — `realism/seed_skus.json` is a stub (Medium) |
| F-04 | Medium | OPEN — Medium — Variety coverage incomplete (Medium) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

