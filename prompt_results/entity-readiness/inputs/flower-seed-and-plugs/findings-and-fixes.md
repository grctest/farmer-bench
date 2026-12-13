# Findings and fixes - flower seed and plugs

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**.

## FLW-01 - Plug SKUs are purchasable but unusable

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts#isSeedProductId:516-522`, `#seedProductIdForCrop:1371-1373`, `#seedLotsForPlantOrder:1376-1390`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:203-221`; `src/farmbench/engine/transplants.ts` (batch raising charges its own per-cell profile, never plug inventory).
- **Why it matters:** The catalog advertises `plug-cut_flowers` and `plug-sunflower_flowers` as 50-cell trays that "establish 50 plants", but the only planting path requires `seed-<cropId>`. `isSeedProductId` does not recognize `plug-*`, the `cell` unit has no seeds/plants conversion, and the transplant system never consumes the plug lot. A farmer can pay for plugs and still be unable to plant.
- **Exact fix:** Introduce one flower/plug product authority, e.g. `FLOWER_PROPAGULE_PRODUCTS` mapping `{cropId, productId, unit, plantsPerUnit}` in `src/farmbench/catalog/seed-populations.ts`, extend `isSeedProductId` to that set, and make `seedProductIdForCrop`/`seedLotsForPlantOrder` accept either the seed or plug product for the crop while converting plug cells to plants for `seedUnits`. Alternatively remove the plug rows until a transplant-from-plug path exists. Do not let a plug id satisfy a different crop.
- **Positive regression:** Order 1 tray of `plug-cut_flowers`, then create a `cut_flowers` plant order; assert the plug lot is accepted, cells convert at 50 plants/tray, and the seed expense posts once.
- **Negative regression:** A `plug-sunflower_flowers` lot cannot satisfy a `cut_flowers` plant order (`VALIDATION_ERROR` naming the expected product).

## FLW-02 - Flower population bands never set the persisted stand target

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/crop-completion.ts:1029-1032` (canola-only `targetPlantsPerAcre`), `:1100-1121` (`createCropStand` call), `src/farmbench/tools/registry-work-order-planting.ts:981-1008`, `1039-1048` (band used for validation/warning only).
- **Why it matters:** `seedPopulationForCrop` returns a real flower band and final stand, but no flower path writes it into the stand. The stand's target plants are caller-declared or absent, so the catalog population is a guardrail rather than a production input, and an agent can omit the target entirely.
- **Exact fix:** In the plant effect/completion, default `targetPlantsPerAcre` for flower crops from `seedPopulationForCrop(crop).finalStandSeedsPerAcre` (or the band midpoint when final stand is null), keeping a caller override only inside the published band.
- **Positive regression:** Plant `cut_flowers` without a target; assert the persisted stand carries the catalog final-stand target.
- **Negative regression:** A caller target outside the band still produces the existing warning/refusal.

## FLW-03 - Saved seed and relicensing have no flower/hybrid guard

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts#SAVED_SEED_PRICE_SHARE:303`, `:824-828`; `src/farmbench/tools/registry/inputs.ts:269-284`, `345-364`; `src/farmbench/engine/input-market.ts#relicenseSeedLot:528-530`.
- **Why it matters:** Any seed SKU, including flower seed, can be ordered as farm-saved at 30% of list and later relicensed. The flower crop rows publish no open-pollinated/hybrid flag, so the policy cannot distinguish a legitimate saved open-pollinated line from a hybrid shortcut.
- **Exact fix:** Add a `savedSeedAllowed` (or `propagation: open_pollinated | hybrid | f1`) field to the crop catalog schema and rows; refuse `savedSeed: true` for flower crops that do not allow it with a specific code and `enablingTool: order_input`; gate `relicense_seed` on the same field.
- **Positive regression:** A crop marked `savedSeedAllowed` still orders at 0.3 and relicenses.
- **Negative regression:** A flower hybrid order with `savedSeed: true` is refused and no discounted lot is minted.

## FLW-04 - Plug ids are inconsistently outside the seed identity

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts#isSeedProductId:516-522` vs `:867-895` (seed-lot minting by category), `#cancelInputOrder:419-421` (seed fee).
- **Why it matters:** A plug order is minted with seed-lot metadata but is not treated as seed for the cancellation fee or the seed-lot options. Two notions of "seed" disagree on the same order.
- **Exact fix:** Decide by `product.category === 'seed'` (or by the explicit propagule set from FLW-01) everywhere, rather than by id prefix; keep `isSeedProductId` only for true seed-shaped ids.
- **Positive regression:** Cancelling a plug order charges the published seed cancellation fee.
- **Negative regression:** Cancelling a non-seed input order still refunds in full.

## FLW-05 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** `src/farmbench/catalog/data/products/seed.json:246-306` (all `estimate/low`); no fixed-seed season.
- **Why it matters:** Source arithmetic gives `360,000c/ac` seed cost against `7,800,000c/ac` gross for cut flowers (4.6%) and `216,000c` against `4,860,000c` for ornamental sunflower (4.4%), but neither is a run result.
- **Exact fix:** Run a fixed-seed 365-day flower season and record NAV, seed expense and bunch revenue; repeat one season for persistence.
- **Positive regression:** The season reaches terminal state without harness faults and reconciles seed expense.
- **Negative regression:** A high-input-price seed shows a lower margin without a harness fault.
