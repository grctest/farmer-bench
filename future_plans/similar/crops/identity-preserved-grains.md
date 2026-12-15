# Identity-preserved grains (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [popcorn.md](./popcorn.md), [cereal-rye.md](./cereal-rye.md), [corn-silage.md](./corn-silage.md).

## Why Iowa

Iowa's corn and soybean base supports specialty grain: waxy corn for wet
millers, high-oleic and food-grade soybeans for crushers and exporters, and
blue or flint corn for mills. Each is a contract crop with a spec-based premium.

What the benchmark cannot test today: `ip_corn`, `ip_soybean` and
`high_oleic_soybean` rows exist, but there is no product identity for waxy,
blue/flint or food-grade lots, no bin evidence and no per-product spec.

The umbrella covers four products with one contract shape:

| Product | Base | Programme | Buyer | Key spec |
| --- | --- | --- | --- | --- |
| Waxy corn | corn | `waxy_corn` (new) | Wet miller | Amylose, moisture |
| Blue/flint corn | corn | `blue_flint_corn` (new) | Food mill | Colour, test weight |
| High-oleic soybean | soybean | `high_oleic_soybean` | Crusher/exporter | Oleic acid, FFA |
| Food-grade soybean | soybean | `ip_soybean` | Exporter/processor | Protein, oil, moisture |

Four near-identical docs would repeat the same gates and settlement helpers.

## Fit with the current system

- Reuses `engine/specialty-contracts.ts` (`SPECIALTY_PROGRAMME_TERMS`,
  `specialtyIdentityGates`, `identityPreservedSettlementCents`,
  `cleanoutHoursRequired`), `market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU`,
  `engine/markets.ts`, `engine/elevator.ts`, `engine/drying.ts` and `grain-handling.json`.
- Reuses `catalog/data/crops/corn.json` and `soybean.json`, variety rows in
  `catalog/data/varieties/varieties.json` and SKUs in `products/seed.json`.
- Genuinely new: five product ids, two programme rows, spec/bin fields on
  `SpecialtyIdentityRecord`, a segregation document id and buyer-type metadata.
- Closest analogue: `ip_corn`/`ip_soybean`. Not a relabel: product-specific
  processor/export contracts with their own specs and bin logistics.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: commodity corn/soybean soils, windows and GDD; the real
  constraint is pollen/seed isolation and colour purity.
- Calendar: base planting and harvest, then the contract window; food-grade
  beans are dried gently to avoid splits.
- Nutrients and water: the base budget; non-trait acres lose trait herbicides,
  so weed control is cultural.
- Rotation, pests and disease: base host groups; rootworm and cyst nematode
  still apply, and blue/flint corn shares the corn group.
- Harvest form: grain segregated at every touch (planter through bin), with
  off-type, moisture, test weight and spec samples as evidence.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only: five product rows in `catalog/data/products/utility.json` (or
   `specialty_grain.json`), SKUs in `seed.json`, variety rows and the two
   programme rows. `CROP_IDS` is unchanged; these are product identities.
2. Mechanics: extend `SpecialtyIdentityRecord` with optional `binId`,
   `segregationEvidence` and `specValue`; add a fail-closed
   `segregated_storage` document and per-programme spec predicates (amylose,
   oleic, colour, protein/oil); settle through
   `identityPreservedSettlementCents`. A mis-spec lot falls to
   `failedLotPriceCents`.
3. Calibration: premiums, spec thresholds, rejection rates and the
   processor/exporter split against Iowa contract terms.

Existing runs stay byte-identical: no opening farm carries these contracts, the
new record fields are optional, and the rows are absent from default scenarios.

## Equipment and facilities

- Existing: planter, combine, grain cart, truck, dryer and bins.
- New: clean bins, a seed tender, sampling probes and a moisture/test-weight meter.
- Facilities: segregated bins with a cleanout log; `cleanoutHoursRequired` is
  2 h per machine plus 1 h per bin.

## Markets and buyers

- Wet millers and starch processors for waxy corn.
- Dry millers and food processors for blue and flint corn.
- Crushers and food-grade soybean exporters for high-oleic and food-grade beans.

Grading is by contract spec; commingling forfeits the premium.

## Economics

Provisional only. Engine anchors are `ip_corn` 50 c/bu, `ip_soybean` 50 c/bu and
`high_oleic_soybean` 75 c/bu (`estimate`, in `SPECIALTY_PROGRAMME_TERMS`); waxy
and blue/flint corn need contract quotes. Calibration must prove a conforming
premium beats the commodity sale after cleanout and rejection risk, within 15%
of an Iowa specialty-grain budget, and that a rejected lot is a real loss.

## Data requests (external sources needed)

- Processor contract terms, premiums and specs for waxy and blue/flint corn.
- High-oleic and food-grade soybean premium schedules with oleic, protein and moisture bands.
- USDA NASS Iowa specialty corn/soybean acreage or value, if reported.
- ISU Extension value-added grain budgets.
- Exporter specs, rejection causes and bin cleanout protocols.

Each missing number blocks a calibration claim and keeps the row `estimate`/low.

## lat.md call-outs

Existing:

- [[marketing-channels#Specialty contracts]]
- [[compliance-trade#Specialty contracts and identity preservation]]
- [[events-markets#Contracts and futures]]
- [[crops#Crop quality and rotation memory]]
- [[catalog#Catalog bundle]]
- [[catalog-domains#Schema and validation]]

When implemented, add the product rows and bin gate to the specialty-contracts
section and update the programme count. Do not edit lat.md before implementation.

## Risks and open questions

- A premium can mask a worse price: a rejected lot settles at commodity less a
  discount, and the contract can be cancelled.
- Pollen contamination and dedicated-bin capital are real constraints.

1. Product identities on existing crops, or distinct `CROP_IDS` entries?
2. Is the bin a storage entity with an identity record, or a lot field?
3. Which buyer leads the first slice: starch processor, food mill or exporter?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- No premium without every gate; a commingled or mis-spec lot settles at the
  failed-lot price.
- A waxy lot above the amylose ceiling is rejected even when off-type passes.
- Premium settlement never exceeds `MAX_IP_PREMIUM_CENTS_PER_BU`.
- A 200-seed sweep shows no negative quantity and no double-paid premium.
