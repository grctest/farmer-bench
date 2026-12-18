# Findings and fixes — `seed-*` / variety ids

Scope: current source at `/workspace/farmer-bench`. No source, test, catalog, config
or `lat.md/` file was modified. Persona seed `1`, `realism_v1`, canonical opening,
365-day horizon. Every finding is **source-verified**; none was runtime-probed.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | S-5 |
| Medium | 2 | S-1, FLW-02 |
| Low | 4 | S-2, S-3, S-4, S-6 |

## Findings

### S-5 — High — Wrong-crop **catalog** variety is accepted at planting and changes yield

- **Finding (source-verified).** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  resolves `catalogVariety` by id alone (lines 779–784: `context?.catalog?.varieties.varieties.find(c => c.id === varietyId)`).
  Unlike the order path (`tools/registry/inputs.ts` lines 215–231, which compares
  `catalogVariety.crop_id` to the seed crop), there is no crop check here. The
  resulting `varietyEffect` (lines 817–824) carries `varietyYieldFactor = catalogVariety.yield_potential_pct / 100`
  and a variety GDD target derived from that row, and is stamped into `effectData`
  at line 1411. `engine/crop-completion.ts#applyPlantCompletion` multiplies
  `annualYieldPotentialPerAcre` by `effectData.varietyYieldFactor` (line 1065)
  regardless of `resolveVarietyTraits`'s later crop check (lines 421–428). An agent
  can therefore attach e.g. `sunflower_flowers_ornamental_tall` (106%) or
  `cut_flowers_mixed_full` (104%) to a corn stand by passing `variety` with a
  matching `seed-corn` lot; the order path alone does not prevent it because a
  plain `seed-<crop>` lot satisfies `input-market.ts#seedLotsForPlantOrder` even
  when a variety id is requested (line 1388). This is economically exploitable and
  materially misleading: the paid variety premium (line 1130–1133) and the yield
  effect are taken from a SKU that is not valid for the crop.
- **Exact fix.** In `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  restrict the `catalogVariety` lookup to varieties valid for the requested crop:
  `c.id === varietyId && (c.crop_id === crop.id || (crop.id === 'corn_early' && c.crop_id === 'corn' && c.id.startsWith('corn_early_')))`.
  If the id is found only in `VARIETIES` of another crop or in the catalog with a
  different `crop_id`, fall through to the existing `UNKNOWN_VARIETY` rejection
  (lines 794–807) with the correctly filtered `available` list. The single
  pre-branch fix covers both the whole-field and zoned paths (varietyEffect is
  computed before the zoned dispatch at line 829). Optionally mirror the guard in
  `input-market.ts#seedLotsForPlantOrder` so a named variety id can never match a
  plain `seed-<crop>` lot with a foreign SKU.
- **Positive regression.** Plant corn with `variety: 'corn_full_110rm'` and a
  `seed-corn` lot: `OK`, the effect carries `varietyYieldFactor 1.05`, and
  completion yield increases accordingly.
- **Negative regression.** Plant corn with `variety: 'sunflower_flowers_ornamental_tall'`
  and a valid `seed-corn` lot: `UNKNOWN_VARIETY` listing only corn varieties, no
  work order, no seed consumption, no cash/ledger change; a zoned field returns the
  same code.

### S-1 — Medium — Five crops have no variety row in either source

- **Finding (source-verified).** `catalog/schemas.ts#CROP_IDS` has 17 crops, but
  `engine/varieties.ts#VARIETIES` covers only 8 (`canola, corn, corn_early, oats,
  sorghum, soybean, sunflower, winter_wheat`) and `catalog/data/varieties/varieties.json`
  covers 9 (`alfalfa, canola, corn, cut_flowers, oats, potato, sorghum, soybean,
  sunflower_flowers`). The union leaves **barley, cover_mix, dry_bean, pumpkin and
  sugar_beet** with no variety row. `observe.ts#get_variety_ranking` returns
  `UNKNOWN_CROP`/`no registered varieties` for those ids (lines 1651–1656), so the
  advertised variety-choice capability is dead for five catalog crops. The prior
  audit recorded the same five (historical lead, re-verified current).
- **Exact fix.** Add at least one source-tagged variety row per missing crop to
  `catalog/data/varieties/varieties.json` (and, for engine parity, to
  `engine/varieties.ts#VARIETIES`) with `maturity_offset_days`, `yield_potential_pct`,
  `disease_resistance_pct` and `seed_cost_premium_pct`; if a crop is intentionally
  default-only (e.g. `cover_mix`), have `get_variety_ranking` return a single
  explicit `default` row with a `defaultOnly: true` label instead of `UNKNOWN_CROP`.
  Keep `engine/varieties.ts#varietiesForCrop` and the catalog inid-indexed parity.
- **Positive regression.** `get_variety_ranking` for each of the five crops returns
  ≥1 ranked choice and `plant_field` with that variety changes the stand effect.
- **Negative regression.** An unknown crop id (e.g. `apple`) still returns
  `UNKNOWN_CROP` and cannot enter a planting path.

### FLW-02 — Medium — Flower population bands never set the persisted stand target

- **Finding (source-verified).** `catalog/seed-populations.ts#SEED_POPULATION_BANDS`
  publishes bands for `cut_flowers` (30,000–80,000 seeds/ac) and
  `sunflower_flowers` (12,000–35,000), and `get_seed_population_guide` publishes
  them. But `engine/crop-completion.ts#applyPlantCompletion` stamps
  `targetPlantsPerAcre` only when `effectData.targetPopulationPerAcre` is present,
  or for canola (lines 1134–1138); `engine/crop-zones.ts#createZoneStand` does the
  same from caller input only (lines 558–560). `registry-work-order-planting.ts`
  lines 1407–1409 stamps `targetPopulationPerAcre` only when the caller supplied
  `targetPopulation*`. A flower stand therefore has no catalog-derived persisted
  emergence/replant baseline, while canola does. Guide and stand disagree.
- **Exact fix.** In `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  replace the `targetPopulationValue === undefined` branch at lines 1407–1409 with
  a default derived from `catalog/seed-populations.ts#seedPopulationForCrop(crop)`:
  choose `finalStandSeedsPerAcre ?? plantedSeedsPerAcre` when
  `band.basis === 'final_stand'`, otherwise `plantedSeedsPerAcre`, rounded; for
  unresolved populations leave the field absent. This flows through both the
  whole-field (`crop-completion.ts`) and zoned (`crop-zones.ts`) paths without
  trusting a caller label. Keep the existing canola special case as a no-op when
  the effect now carries the value, or remove it to avoid two authorities.
- **Positive regression.** `plant_field` on `cut_flowers` with no `targetPopulation`
  produces a stand whose `targetPlantsPerAcre` is within 30,000–80,000 and matches
  `get_seed_population_guide`; crust/replant advice has a live baseline.
- **Negative regression.** `plant_field` on a non-flower crop with no supplied
  target keeps its current behaviour (or gains the same catalog-derived target if
  applied generically); an implausible caller target is still refused by the
  band-midpoint guard at lines 1032–1058.

### S-2 — Low — `catalog/data/realism/seed_skus.json` is a stub

- **Finding (source-verified).** The file contains a single placeholder rule
  (`seed_skus_rule_1`, `value: true`, estimate/low) and no SKU rows. No source
  symbol consumes a `seed_skus` domain (only the realism README and loader file
  scan reference it). The prompt's scope guardrail names SKU coverage as an audit
  target, so realism-mode SKU coverage is unproven.
- **Exact fix.** Either populate `seed_skus.json` with the 17 `seed-*` ids + 2
  `plug-*` ids and per-SKU units/provenance and add a validating consumer in
  `src/farmbench/catalog/realism.ts#loadRealismCatalogs` (or in
  `catalog/seed-populations.ts#assertSeedPopulations`), or delete the file and its
  README row so the loader does not advertise a stub domain.
- **Positive regression.** A realism run resolves every purchasable seed/plug SKU
  through a validated realism row with matching units.
- **Negative regression.** A misspelled or missing SKU fails catalog load with a
  `FarmBenchValidationError` naming the id.

### S-3 — Low — Duplicate variety ids in `rankVarietiesCanonical`

- **Finding (source-verified).** `engine/varieties.ts#VARIETIES` and
  `catalog/data/varieties/varieties.json` share three exact ids:
  `canola-early-1000gdd`, `canola-full-1100gdd`, `corn_early_95rm` (the last with
  different crop ids: `corn_early` in engine, `corn` in catalog).
  `rankVarietiesCanonical` concatenates engine and catalog arrays and sorts
  (lines 293–326) with no deduplication, so `get_variety_ranking` publishes two
  rows with the same id for canola and `corn_early`. Catalog ids are unique inside
  `parseVarietyCatalog`; the merge is the gap.
- **Exact fix.** In `engine/varieties.ts#rankVarietiesCanonical`, deduplicate the
  merged list by `id` before sorting: prefer the catalog row when `input.catalog`
  is present (it is the purchasable SKU), otherwise the engine row; for
  `corn_early_95rm` keep exactly one crop assignment consistent with
  `catalog/varieties.ts#varietiesForCropFromCatalog`'s `corn_early` exception.
- **Positive regression.** `get_variety_ranking` for canola and `corn_early` returns
  one row per id; ids unique within each crop response.
- **Negative regression.** Distinct ids (e.g. `corn-95rm` vs `corn-105rm`) remain
  and ordering by `expectedYieldFactor` is unchanged.

### S-4 — Low — No paired economic evidence for seed/variety choice

- **Finding (committed-artifact + source-verified).** Neither
  `runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` nor
  `docs/reference/scripted-year-baseline.json#lensCounterfactuals` contains a
  seed- or variety-choice careful/control pair. Source shows the *mechanism*
  (premium cost and yield factor) but not that the higher-yield variety pays over
  365 days. The prior audit's "not evidenced" note is a historical lead,
  re-verified current.
- **Exact fix.** Add a `LensCounterfactualSpec` (e.g. `seed-variety-high-vs-default`)
  to `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES`
  using an opening-state transform that buys the high-yield catalog variety and a
  control that buys the default, with `metric: 'nav'`; publish the paired delta via
  `runner/scenario-library.ts#runLensCounterfactual`/`#publishLensCounterfactual`
  and regenerate `docs/reference/scripted-year-baseline.json` through the
  sanctioned script.
- **Positive regression.** The careful arm's terminal NAV exceeds the control's on
  the published seed and the delta appears in the committed artifact.
- **Negative regression.** A low-yield, high-premium variety does not show a
  positive delta, and a failing/absent lens blocks the reference check.

### S-6 — Low — `plant_field` description names a phantom `buy_input` tool

- **Finding (source-verified).** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
  line 296 tells the agent a seed shortage leaves the order queued with
  "`buy_input`/`order_input` recovery". No `buy_input` tool is registered anywhere
  under `src/farmbench/tools`, and `engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`
  does not map it. The engine's actual hint is `order_input`
  (`input-market.ts#requireSeedInventoryForPlantOrder` line 1468). A text-only
  agent may follow a phantom id into `UNKNOWN_TOOL`.
- **Exact fix.** In `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`,
  change the `plant_field` description to name only `order_input` (and optionally
  `activate_work_order` for the queue), and add a registry-derived check over tool
  descriptions alongside `registry.ts#enablingToolCoverageReport` so future hints
  cannot drift.
- **Positive regression.** Every tool name embedded in the `plant_field`
  description resolves via `findTool`/`providerVisibleTools`.
- **Negative regression.** A seeded description with `buy_input` fails the
  coverage report with `unresolved: ['buy_input']`.

## Resolved since prior audit (source-verified current state, not open findings)

The prior report in this folder (dated lead, **historical**) is treated only as a
lead. The following items it and the prompt's "post-remediation" notes list as
fixed were re-derived from current source and are **not** re-reported as open:

- Flower variety rows exist in `catalog/data/varieties/varieties.json`
  (`cut_flowers_mixed_early/full`, `sunflower_flowers_ornamental_early/tall`).
- Purchase ordering: `order_input` integer quantity (`Number.isSafeInteger`),
  supplier lead (`leadDays` 1/7/3), 10% seed deposit (`SEED_ORDER_DEPOSIT_PCT`),
  next-morning delivery (`deliverDueInputOrders`), named lot creation
  (`mintOrderedSeedLot`), variety crop-identity gate at order
  (`inputs.ts` 215–231), and at-most-once seed consumption
  (`consumeSeedInventoryForPlantOrder` work-order ids) are live.
- Catalog price authority and closed provider schemas: `ProductCatalogSchema`,
  `loadProductCatalog`, `schemaWithExtraArgs`, `validateToolArgs`,
  `normalizeToolArgKeys`; no caller price reaches seed settlement.
- Non-destructive rejections and observation/invariant coverage: Stages 6–7 traces;
  `assertStateInvariants` and `assertLedger` reconcile cash.
- Current stand-development authorities `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`
  (600) and `#stageForStandGdd` are present and called (`phenology.ts` 761,
  `crop-zones.ts` 790, `agronomy.ts` 279).

Issues explicitly carried forward as **still open** (this audit): S-1, S-2, S-3,
S-4, FLW-02, plus new high-severity S-5 and Low S-6.

## Not claimed

No runtime behavior was re-probed; no fixed-seed dispatcher probe was run (no
operator authorization); no tests, check chain or live model provider were used.
