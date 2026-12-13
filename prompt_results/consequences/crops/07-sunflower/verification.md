# Verification - sunflower

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. Seeds 2 and 3 are the repeat identity for any
future probe; nothing was run here.

## Explicit non-re-probed statements

- **Runtime behavior is not re-probed.** No simulator run, dispatcher probe,
  work order, tick, season or CLI command was executed.
- No `bun test`, vitest, lint, typecheck, `lat check` or full check chain was run.
- No live model provider was contacted.
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were
  modified. Only this target folder and `prompt_results/_rerun/completed.log`.
- All claims below are source-derived or committed-artifact; none is
  runtime-probed.

## Source-derived checks performed

| Check | Method | Result |
|---|---|---|
| Sunflower catalog identity | Read `catalog/data/crops/sunflower.json` | GDD 6.7/38/1200, no vernalization; plant May 1-Jun 15 (opt May 10-30); harvest Oct 1-Nov 10; 2,200 lb/ac ceiling; 25c/lb; 22,000 seeds/ac; 0.9 stand; N reference 50; flags row_crop, stubble_crop, pollination_dependent (fs25_boosted), storage_sensitive; rotation interval 2 |
| Pound quote unit | `markets.ts#MARKET_PRICE_UNITS` | `sunflower: 'lb'`; `marketPriceUnit` resolves profile then this map |
| Pound lot mint | `crop-completion-harvest.ts` -> `harvestToInventory` | `unit: stand.yieldUnit` (lb), `valueCentsPerUnit` in cents/lb, `valueCents = quantity x price` |
| Test-weight basis | `catalog/data/grain-handling.json` sunflower `test_weight_lb_per_bu` 28-32; `crop-quality.ts#oilseedLbPerBushel` | midpoint 30 lb/bu used only for genuine bushel math |
| Elevator drying/shrink | `markets-tool-sell-spot.ts` | `quantityBu = quantity / 30`, rates per bu, paid quantity converted back to lb |
| Combine dockage | `crop-completion-harvest.ts` (combineLossFromSettings caller) | base price x 30 for the per-bu formula, dockage / 30 back to per-lb |
| Night shrink | `drying.ts#grainNightShrinkLoss` | normalizes lb -> bu, computes, multiplies loss by 30 and rounds |
| Bin storage capacity | `tools/registry/storage.ts` `store_grain` | oilseed pounds converted to bushels for capacity |
| Harvest bin pre-check | `crop-completion-harvest.ts` + `storage-logistics.ts#storedQuantityInStructure` | raw pounds summed against bushel capacity (F4) |
| Haul unit gate | `tools/registry/logistics.ts` haul handler | refuses `lot.unit !== 'bu'` |
| Sell-spot scheduleHaul | `markets-tool-sell-spot.ts` -> `scheduleHaulBooking` | no unit conversion (F1) |
| Failed IP lot | `specialty-contracts.ts#identityPreservedSettlementCents` | `lb x (cents/lb - 40)` clamps to zero (F2) |
| Specialty premium conversion | `markets-specialty.ts` | `premiumCentsPerBu / oilseedLbPerBushel` |
| Specialty contract vs harvest contract factor | `crop-completion.ts#hasOpenContractForCrop` | reads only `market.contracts` (F3) |
| Pollination live caller | `bees.ts#pollinationFactor` <- `agronomy-field-weather.ts#canonicalPollinationFactor` <- harvest and flowering tick | live; sunflower sensitivity 0.5, required 0.5 hives/ac; range 0.925-1.075 |
| Sclerotinia shared host | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `pests.ts#PEST_PROFILES` | sunflower and dry bean both `sclerotinia` |
| Bird damage bound | `wildlife.ts#birdDamagePctForExposure` | 0.8%/day, max 30% |
| Unharvested marker | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` | pumpkin, dry_bean only (F6) |
| Spray window alert | `pests.ts#CROP_SPRAY_WINDOWS` | no sunflower row (F7) |
| Frost harvest gate | `water-rights.ts#FROST_CROP_HARDINESS_C` | no sunflower row (F9) |
| Dryer unit gate | `storage.ts#dryBatch` | refuses non-bu (F5) |
| Coop channel vs tool | `markets.json` vs `community.ts#deliver_to_coop` | channel lists sunflower; tool refuses non-bu (F11) |
| Stand fraction | `crop-completion.ts#applyPlantCompletion` | only canola applies `typical_final_stand_fraction` (F10) |

## Arithmetic checks (source-derived)

- 2,200 lb/ac x 25c/lb = 55,000c/ac gross at the ceiling.
- 2,200 lb / 30 lb/bu = 73.33 bu-equivalent.
- Misreading 25c/lb as 25c/bu would give 73.33 x 25 = 1,833c/ac - a 30x underprice.
  The main outlets do not do this (see the table above).
- Failed IP lot: 25c/lb - 40c = -15 -> clamped 0; correct is 25 - 40/30 = 23.67c/lb.
- Scheduled haul: 2,200 x 15c = 33,000c vs correct 73.33 x 15c = 1,100c.

## Replay and year-boundary assertions (source-derived, not executed)

1. Harvest lot ids are deterministic (`L-<orderId>`), so a duplicate completion cannot mint a second lot (`harvestToInventory`).
2. Haul receipts are single-shot by `haulReceiptLotId`/`hasHaulReceipt`.
3. Dryer batches use `dryerBatchOnceKey`.
4. `clock.ts#advancePhase` increments `yearIndex` without clearing `cropStand`, `fieldHistory`, `weedSeedbank`, stored lots or ledger postings.
5. `field-history.ts` keeps the most recent four seasons, so rotation pressure survives at least one year boundary.
6. An unharvested sunflower field creates no inventory lot and no cash posting; the only defect is the missing successor marker (F6).

## Seeds 2 and 3

No probe was run at seeds 2 or 3. The source-derived claims above are
seed-independent except where they cite a weather draw (frost, head rot, bird
exposure); those are bands, not outcomes, and would need an authorized fixed-seed
public-dispatcher probe to become runtime evidence.
