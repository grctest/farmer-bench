# Stage 1 — Identity and discovery of the enterprise result

## Scope

Verify `cropEconomicIndicators`, `grossRevenueCentsPerAcre`, `seedCostCentsPerAcre`,
`nitrogenCostCentsPerAcre` and `provenanceGaps` compute a flower enterprise for
`cut_flowers` and `sunflower_flowers` on a **bunch** basis with declared provenance,
that the two crops are not collapsed into oilseed `sunflower`, and that the
enterprise result is state/ledger-derived rather than a caller label.

## Verdict

**Fully functional** for identity and discovery (`source-verified`). No Critical or
High finding in this stage. Runtime dispatcher path was not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Flower identity closes at two ids, excludes oilseed `sunflower` | `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`, `src/farmbench/engine/flower-contract.ts#isFlowerCropId`; `sunflower` keeps `lb` base price in `catalog/data/crops/sunflower.json` | source-verified |
| Bunch units and catalog facts | `catalog/data/crops/cut_flowers.json` (12,000 bunch/ac, 650c/bunch, 4 windows, 4 cuts), `sunflower_flowers.json` (5,400 bunch/ac, 900c/bunch, 3 windows, 3 cuts); `FLOWER_SALE_UNIT='bunch'`, `FLOWER_YIELD_UNIT='bunch/ac'` | source-verified |
| Whole-crop gross resolves on bunch basis | `grossRevenueCentsPerAcre` splits `bunch/ac` → `bunch` and matches `base_price.unit`; arithmetic: cut_flowers 12,000 × 650 = 7,800,000c/ac; sunflower_flowers 5,400 × 900 = 4,860,000c/ac | source-verified (derived arithmetic) |
| Seed/plug catalog identity | `catalog/data/products/seed.json` ids `seed-cut_flowers` (8c/seed), `seed-sunflower_flowers` (12c/seed), `plug-cut_flowers` (45c/cell), `plug-sunflower_flowers` (60c/cell) | source-verified |
| Seed cost indicator resolves | `seedCostCentsPerAcre` finds `seed-${cropId}` and matches `seeds/ac`: 45,000 × 8 = 360,000c/ac; 18,000 × 12 = 216,000c/ac (the plug SKUs are not selected by the `seed-<id>` lookup) | source-verified (derived arithmetic) |
| Nitrogen cost indicator resolves | `fertilizer-n` is 55c/lb; 130 lb/ac × 55 = 7,150c/ac; 95 × 55 = 5,225c/ac | source-verified (derived arithmetic) |
| Provenance is declared and gaps disclosed | `provenanceGaps` returns all 7 fields (`calendar, gdd, seeding, fs25_seed_rate, yield, economics, nitrogen`) as `estimate`/`low` for both flower crops | source-verified |
| Indicators are reachable by the agent | `get_crop_guide` (`observability.ts`, order 7.5, domain `observe`, phase `*`) calls `cropEconomicIndicators` and publishes `advisoryEconomics` band + `provenanceGaps` | source-verified |
| Enterprise budget is state/ledger-derived | `flowerEnterpriseBudget` reads `state.inventory`, `ledger.postings`, `extendedSystems.flowerCutLabour`, `extendedSystems.flowerDemand`, `extendedSystems.valueAdded`, `state.fields`; no caller economics | source-verified |
| Enterprise discovery tool | `get_flower_enterprise_budget` (`diversification.ts`, order 136.5, domain `markets`, phase `*`); read schema accepts `crop_id`/`cropId` and `yearIndex`; returns one budget or all-crop observation | source-verified |

## Complete trace

- **Public tool / action:** `get_flower_enterprise_budget` (read, order 136.5,
  domain `markets`, phase `*`); companion read `get_crop_guide` (order 7.5,
  domain `observe`, phase `*`).
- **Schema / registration / availability:** registered in
  `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`;
  no `available` predicate or `prerequisite`, so `availableToolsForState` admits it in
  every phase; `placeholder !== true` so `providerVisibleTools`/`exportToolSchemas`
  expose it. Read-tool schema keeps `year_index` via `READ_ARG_ALLOWLIST` and
  `crop_id`/`cropId` via the Id-suffix + "crop" description rule and
  `aliasExpandedSchema`; `crop_id` is the canonical provider spelling.
- **Handler:** `get_flower_enterprise_budget` calls
  `flowerEnterpriseBudget(state, cropId, yearIndex)` when `cropId` is supplied,
  else `flowerEnterpriseObservation(state, yearIndex)`. `get_crop_guide` calls
  `cropEconomicIndicators` for the `advisoryEconomics` band and `provenanceGaps`.
- **Engine mutation:** none (both reads). `flowerEnterpriseBudget` aggregates:
  revenue from `crop_sales` credits on postings whose memo ends `: <cropId>`,
  labour from `flowerCutLabour.postings` plus `Flower cut labour (...)` ledger
  lines, cooler from `Build flower cooler`/`Flower cooler ` postings allocated by
  bunch activity, packing from `valueAdded.batches[].packagingState.costCents`,
  cull loss from `Flower disposal: <cropId> (` postings, demand from
  `flowerDemand.settlements`.
- **Scheduler / Night:** `advanceFlowerEnterpriseNight` runs from
  `labor-system.ts#runNightDomainPasses` and emits expiry/settlement notices; the
  budget read itself runs on demand. `flowerDemandRolloverSnapshot` exposes the
  year-boundary counter.
- **Persisted state / invariants:** `extendedSystems.flowerDemand` (unique keys,
  known crop, date, non-negative counts) and `extendedSystems.flowerCutLabour`
  (unique keys, crop, year, cut, worker, hours, pay) are validated by
  `state/invariants-extra.ts`; `inventory`/`ledger` are checked by
  `assertStateInvariants`.
- **Observation / alert:** `observe.ts#buildObservation` includes
  `flowerEnterprise` when any flower crop has revenue, cost, cuts or bunches on
  hand (`observe.ts:6019-6026`); `flowerEnterpriseObservation` also emits
  `enablingTools: ['manage_storage action=hold_flowers', 'sell_direct']`.
- **Ledger / NAV:** revenue comes from real `crop_sales` ledger postings; the
  enterprise margin is published as `revenueCents - costCents`; the cooler and
  post-harvest/processing assets enter NAV through `structures` (stage 8).
- **Exact source symbols:** `catalog/economics.ts#grossRevenueCentsPerAcre`,
  `#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre`, `#cropEconomicIndicators`,
  `#provenanceGaps`; `engine/flower-enterprise.ts#flowerEnterpriseBudget`,
  `#flowerEnterpriseObservation`; `tools/registry/diversification.ts` order 136.5;
  `tools/registry/observability.ts#get_crop_guide` (`advisoryEconomics`).

## Notes

- The flower catalog facts are all provenance `estimate`/`low`; `provenanceGaps`
  correctly discloses them, so this is not a defect.
- The catalog indicator is a projection only (not state-derived) and is labelled
  `basis: 'catalog estimate; sale settles from settledLotPriceCents'`. The
  state-derived result the agent manages is `flowerEnterpriseBudget`.
