# Findings and fixes - mixed flower + oilseed sunflower farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: Medium 2, Low 2.

## F95-01 - Medium: no separate flower NAV line

- Evidence: `src/farmbench/engine/state/nav.ts#detailedNavSync` delegates to `computeDetailedNav`, and `nav.ts` contains no flower-specific bucket; flower inventory and stands fold into generic inventory/stand values.
- Impact: the "each enterprise's contribution separately" check cannot be answered from NAV; an agent cannot see the flower block's asset value apart from the oilseed block.
- Fix: add a flower inventory/stand bucket in `src/farmbench/engine/state/nav.ts` (and its breakdown type) keyed by `isFlowerLot`/flower stand ids.
- Regression scenarios - positive: a flower bunch lot appears in its own NAV line and the total still reconciles to the balance sheet. Negative: an oilseed sunflower lot never enters the flower line.

## F95-02 - Medium: zoned flower lots reuse the grain `L-` prefix

- Evidence: `src/farmbench/engine/crop-zones.ts#harvestZone` mints `L-<field>-<zone>-<crop>-Y<year>-cutN`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` mints `FL-<orderId>`. The resolved MX-05 claim (FL- disjoint from oilseed L-) holds only on the whole-field path.
- Impact: namespace separation is incomplete; tooling that classifies lots by prefix cannot tell a zoned flower lot from a grain lot.
- Fix: mint `FL-<field>-<zone>-Y<year>-cutN` for flower lots in `harvestZone` (keep `cutN`).
- Regression scenarios - positive: zoned flower lots carry `FL-` and remain unique across zones/cuts. Negative: zoned grain harvest keeps `L-`.

## F95-03 - Low: no stem-level lot unit

- Evidence: `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` is `bunch`; `#FLOWER_STEMS_PER_BUNCH` converts stems only for math.
- Impact: the prompt's "missing stem/bunch unit" premise is stale for bunch; a per-stem lot unit genuinely does not exist. This is a documentation drift, not a live defect.
- Fix: if stem-level inventory is desired, add it to `flower-contract.ts` and the handling catalog; otherwise refresh the prompt notes.
- Regression scenarios - positive: bunch lots stay whole through `consumeInventoryQuantity`. Negative: a stem unit never triggers bushel math.

## F95-04 - Low: prompt's MX-04/MX-05/MX-06 leads partially stale

- Evidence: flower variety rows exist in `src/farmbench/catalog/data/varieties/varieties.json` and resolve through `varietiesForCrop`; `flower_cull` and `oil_crush` are distinct channels.
- Impact: none current, but MX-05's prefix claim needs the F95-02 caveat.
- Fix: update the implementation notes.
- Regression scenarios - positive: variety ranking returns the four flower rows. Negative: oilseed sunflower never resolves a flower variety.
