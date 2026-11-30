# Consequence audit — annual cut flowers (`cut_flowers`)

Source-only audit of neglected, delayed, mistimed, overcrowded, contaminated and mis-stored `cut_flowers` production. No runtime probe was authorized; no test, lint, typecheck, `lat check`, full check chain or provider was run.

## Overall verdict

**Partially functional.** The repeat-cut care → four-window cut → grade → cooler → florist chain is live and state-derived, but the frost-hardiness table has no flower entry, `cut_flowers` is absent from the Sclerotinia rotation host group, harvested lots are minted without a `storageStructureId` (so cooler occupancy is undercounted), and florist settlement prices bunches grade-blind. Economic viability is **not verifiable** source-only; the committed reference year is unprofitable on seeds 1/2/3.

## Technical-support result

Live: `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` (`cut_flowers` is both `CROP_IDS` and a flower id, `stand_life_years: 1`); `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#createFlowerCuttingState` (four June–September 1–20 windows, 650 °C·d per cut, `flowering` maturity); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (re-checks the window at completion, stamps grade and cooler setpoints, charges cut labour); `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#advanceFlowerQuality`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#flowerDemandHeadroom`, `#flowerEnterpriseObservation`.

Missing or partial: no `cut_flowers` key in `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`; no `cut_flowers` key in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sunflower_flowers` is present); `src/farmbench/engine/harvest.ts#harvestToInventory` sets no `storageStructureId` on the minted bunch lot; `settleFloristDemand` uses `src/farmbench/engine/markets.ts#marketPriceForLot` rather than `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Economic result

Not verifiable source-only. Catalog basis is 650 cents/bunch with a 12,000 bunch/ac ceiling and 130 lb N/ac reference — all `estimate`/`low` confidence. Four cut labour hours and cooler energy are posted, but realized revenue at grade-blind florist cash cannot be proven profitable without a dispatcher probe. The committed reference (`docs/reference/scripted-year-baseline.json`) marks seeds 1/2/3 unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents); that artifact is committed-artifact evidence only.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; seeds `2` and `3` are the repeat identity; 730 days is used for cut-counter/year-boundary claims; `realism_v1` is used only where zone/weather cut-window seams matter. No dispatcher probe was authorized; runtime is not re-probed.

## Evidence classes

- **source-verified** — definition and a live caller were read in current `src/`.
- **committed-artifact** — reference artifacts and golden hashes read as historical data only.
- **historical** — prior `lat.md` prose and prior audits, used as leads only.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- `cut_flowers` is a `FLOWER_CROP_IDS` member, never an oilseed `sunflower` or the distinct ornamental `sunflower_flowers`; no bushel/test-weight logic applies to a bunch lot.
- Dynamic field, zone, lot and cut ordinal ids must come from persisted state; none are invented here.
- A helper, catalog constant, notice or schema without a live caller is not counted as an implemented consequence.

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
