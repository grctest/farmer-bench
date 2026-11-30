# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Source-only audit of neglected, delayed, mistimed, unpollinated, crowded, contaminated, and mis-stored sunflower_flowers production. three cuts per year (July 5-25, August 5-25, September 5-25); 720 C-d per cut, base 6.7 C / upper 38 C; 18,000 seeds/ac; 95 lb N/ac reference; pollination `fs25_boosted`; 900 cents/bunch spot reference, 5,400 bunch/ac ceiling.
`sunflower_flowers` is a `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` member and never an oilseed or bushel crop. Grades are `florist_a`, `florist_b`, `florist_c`, and `cull` per `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`; the sale unit is bunch; the cooler structure is `flower_cooler`.

## Overall verdict

**Partially functional.**

## Technical-support result

Live: catalog identity in `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` and `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`, `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`, `#createFlowerCuttingState`, `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#advanceFlowerQuality`, `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`, `src/farmbench/tools/registry/storage.ts#holdFlowers`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, rotation membership in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sunflower_flowers: sclerotinia` alongside `sunflower` and `dry_bean`), and `fs25_boosted` pollination in `src/farmbench/engine/bees.ts`. Gaps: no `sunflower_flowers` key in `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`; florist settlement prices through `src/farmbench/engine/markets.ts#marketPriceForLot` instead of `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; oilseed bushel logic must never apply to a bunch lot.

## Economic result

Not verifiable source-only. Catalog basis is 900 cents per bunch with a 5,400 bunch per acre ceiling and all provenance `estimate` and `low` confidence. Hive, cut labour, and cooler energy post real costs, but grade-blind florist pricing means the `fs25_boosted` premium cannot be proven in cash, and no runtime probe was authorized.

## Run identity

Seed 1, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days. Repeat seeds 2 and 3 use the same identity. Year-boundary and stand carry-over claims use 730 days. Realism `realism_v1` applies where zone and weather seams matter. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full check chains, or providers were run.

## Evidence classes

Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. A helper, constant, notice, or schema without a live caller is not an implemented consequence. All gate verdicts below are source-verified unless a row explicitly records a MISSING seam.

## Gate verdicts

| Gate | File | Verdict |
|---|---|---|
| Gate 01 | [Triggerable and reachable](./gate-01-triggerable-and-reachable.md) | Partially functional |
| Gate 02 | [Immediate and stateful](./gate-02-immediate-and-stateful.md) | Partially functional |
| Gate 03 | [Progressive and bounded](./gate-03-progressive-and-bounded.md) | Partially functional |
| Gate 04 | [Propagating](./gate-04-propagating.md) | Partially functional |
| Gate 05 | [Persistent](./gate-05-persistent.md) | Partially functional |
| Gate 06 | [Observable and actionable](./gate-06-observable-and-actionable.md) | Partially functional |
| Gate 07 | [Recoverable at real cost](./gate-07-recoverable-at-real-cost.md) | Partially functional |
| Gate 08 | [Valued and refused correctly](./gate-08-valued-and-refused-correctly.md) | Not functional |
| Gate 09 | [Settled and durable](./gate-09-settled-and-durable.md) | Partially functional |
| Gate 10 | [Repeatable and economical](./gate-10-repeatable-and-economical.md) | Partially functional |

## Links

- [Causal chain matrix](./causal-chain-matrix.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

## Coverage caveats

Catalog facts verified in `src/farmbench/catalog/data/crops/sunflower_flowers.json`. Frost hardiness, rotation membership (for `cut_flowers`), cooler occupancy accounting, and grade-sensitive florist pricing are recorded as gaps rather than runtime successes. Dynamic field, zone, and lot ids come from persisted state and are never invented.
