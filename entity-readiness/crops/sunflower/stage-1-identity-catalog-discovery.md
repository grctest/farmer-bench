# Stage 1 — Identity, catalog and discovery (`sunflower`)

**Stage verdict: Partially functional.** Catalog identity, GDD basis, lb/ac
yield and ¢/lb price are correct and load correctly; the specialty oil
contract is absent and the `fs25_boosted` flag is not consumed by the engine.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Catalog ID/name load | `src/farmbench/catalog/crops.ts:10` `loadCropCatalog`, `:165` `findCropDefinition`; `catalog/data/crops/sunflower.json:2-3` | source-verified | Exposed | pass |
| ID in closed union | `src/farmbench/catalog/schemas.ts:50` `CROP_IDS` | source-verified | Exposed | pass |
| Seed population 22,000/ac | `catalog/data/crops/sunflower.json:35` seed rate; `src/farmbench/catalog/seed-populations.ts:186-199` `seedRateSeedsPerAcre`, `:207` `seedPopulationForCrop` (planted 22,000; final stand 19,800 at 0.9) | source-verified | Executed | pass |
| Row/stubble/pollination/storage flags | `sunflower.json:71-77` `pollination_effect:'fs25_boosted'`, flags; `src/farmbench/catalog/loader.ts:423-426` consistency check | source-verified | Exposed | pass |
| GDD 6.7/38/1200, no vernalization | `sunflower.json:4-10`; `src/farmbench/catalog/crops.ts:54` `assertCanonicalGddUnits`, `:100` upper>base check | source-verified | Effective | pass |
| Yield 2,200 lb/ac + price 25¢/lb, unique lb basis | `sunflower.json:59-68`; `src/farmbench/catalog/economics.ts:61-79` `grossRevenueCentsPerAcre` (yieldUnit `lb` === basePrice.unit `lb` → 55,000¢/ac) | source-verified | Settled | pass |
| Settled in pounds, not silently bushels | `src/farmbench/engine/crop-completion.ts:658-661` `yieldUnit` from `yield_ceiling.unit` → `'lb'`; `:1152-1184` `harvestToInventory` with `unit: stand.yieldUnit`, `valueCentsPerUnit = base_price.amount_cents(25) * settledValueFactor` | source-verified | Settled | pass |
| Specialty oil programme | `src/farmbench/engine/specialty-contracts.ts:584-693` `SPECIALTY_PROGRAMME_TERMS` (only ip_corn, ip_soybean, malting_barley, high_oleic_soybean, ethanol_processor) | source-verified | Reachable | **fail — SF-04** |
| `fs25_boosted` discoverability | catalog only: `sunflower.json:71`; engine boost driven by hardcoded `src/farmbench/engine/bees.ts:457-473` `CROP_POLLINATION`, not the catalog flag | source-verified | Observable | **partial — SF-09** |
| `get_crop_guide` exposes window/yield/price/pollination | `src/farmbench/tools/registry/observability.ts:774-879` — generic bulletin, GDD target only (`ZONE_GDD_TARGETS`), no yield/price/pollination | source-verified | Observable | **fail — SF-07** |
| Variety resolution | `src/farmbench/engine/varieties.ts:29-101` `VARIETIES`/`varietiesForCrop` — no sunflower row | source-verified | Reachable | partial — SF-11 |

## Full trace

- **Public tool/action + exact schema.** `get_crop_guide` (domain `observe`,
  phase `*`, generated fallback schema; required-arg alternatives none) at
  `tools/registry/observability.ts:777-783`; accepts
  `crop`/`cropId`/`crop_id` via `stringArgAny`. `get_field_status` at
  `observability.ts:185-190` accepts `field_ids[]`, `include_zones`, cursor/
  limit (≤25). `get_observation` at `tools/registry/observe.ts:263`.
- **Registration / availability predicate.** `TOOL_REGISTRY` built once at
  `tools/registry.ts:380-429`; uniqueness asserted `:432-441`; phase index
  `:452-468`; `availableToolsForState` `:498-517` (phase + `available` +
  `prerequisite` domain gate); both read tools are phase `*` and have no
  domain prerequisite, so always available. `providerVisibleTools`
  `:520-522` (excludes `placeholder`), `exportToolSchemas` further down
  `registry.ts`. No duplicate registration for these names (source-verified).
- **validateToolArgs / normalizeToolArgKeys.** `runner/dispatcher.ts:1169`
  calls `validateToolArgs` (`runner/tool-validation.ts`); aliases normalized
  at `dispatcher.ts:1387` via `tools/registry-types.ts#normalizeToolArgKeys`
  and `TOOL_ARG_ALIASES`. For `get_crop_guide` no required alternatives are
  declared (`registry.ts:259-313`), so a bare `crop` string passes.
- **invokeTool → handler.** `dispatcher.ts:798` `invokeTool`, `:881`
  `invokeToolCore`; handler is the `invoke` closure at
  `observability.ts:783-879`; read-only, no engine mutation.
- **Engine mutation.** None. Catalog load
  (`catalog/crops.ts:10`, `catalog/loader.ts`) resolves sunflower from JSON
  with the exact field values above.
- **Scheduler / Night caller.** None for discovery; `findCropDefinition` is
  reached from planting settlement at `crop-completion.ts` and from tool
  contexts via `LoadedCatalogBundle` (`registry-types.ts:30-38`).
- **Persisted state + invariants.** `sunflower.json` is hashed into the
  catalog bundle (`catalog/loader.ts#hashCatalogBundle`, documented in
  `lat.md/catalog-domains.md`), so identity/unit edits change provenance;
  `assertStateInvariants` (`engine/state/invariants.ts`) validates stands but
  not catalog content at runtime (source-verified).
- **Observation / alert.** `get_crop_guide` returns stages array
  `planted→emergence→vegetative→flowering→grain_fill→mature` and
  `gddTarget=1200` (`observability.ts:824-832`, `engine/crop-zones.ts:121`);
  no pollination flag or lb/ac economics published (SF-07/SF-09).
  `get_field_status` publishes stage/predictedFloweringDay but not pollination
  status (stage 7).
- **Ledger / NAV settlement.** None at discovery. Downstream unit correctness
  rests on `catalog/economics.ts:74-79` and `crop-completion.ts:658/1183`
  (positive result: lb × ¢/lb, no ×56/60 bushel conversion anywhere in the
  sunflower sale path — source-verified).
- **Evidence class.** All rows source-verified; the 55,000¢/ac figure is
  source-derived arithmetic, not a runtime probe.

## Notable gaps

- **SF-04 (High):** no oilseed programme in `SPECIALTY_PROGRAMME_TERMS`; the
  advertised specialty oil contract, its approved SKU, quality gates and
  price spread are unreachable through `sign_specialty_contract` /
  `get_specialty_terms` (`tools/registry/markets-specialty.ts:353,716`).
- **SF-07 / SF-09 (Medium):** discovery does not tell the agent that hive
  density matters; the `fs25_boosted` catalog string has no consumer.
- **SF-11 (Medium):** `varietiesForCrop('sunflower')` is empty, so no
  maturity/drought/disease tradeoff is selectable for this crop.
