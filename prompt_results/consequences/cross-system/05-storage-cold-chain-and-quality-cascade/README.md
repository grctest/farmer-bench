# Consequence audit 05 - storage, cold chain and quality cascade

## Scope

How a product fails from intake through temperature, moisture, contamination and pest exposure, then regrades, is refused, is distressed-sold and is disposed of. Covered product surfaces: grain (including oilseed), milk, eggs, forage, fruit/produce and root crops, flowers, honey and fish, all read through the same persisted lot truth. The cross-outlet row (donation, feed diversion, salvage, insurance, collateral, neighbour sale) is audited as the anti-laundering boundary.

The audit asks one question per product: does one persisted grade/temperature/moisture/hold truth travel from intake to every final outlet, and does every outlet price or refuse it the same way?

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2` and `3` specified by the prompt; not executed because runtime is not authorized) |
| Ruleset | `realism_v1` |
| Opening scenario | Canonical opening; prompt defaults, observability `full`, livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for long storage and year-boundary assertions |

Runtime is **not re-probed**: no minimal fixed-seed public-dispatcher probe was authorized, and no tests, lint, typecheck, `lat check`, full checks or live model providers were run. Seeds 2/3 and the 730-day run are recorded as replay specifications, not as executed evidence.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` this session (the dominant class here).
- **committed-artifact** - `lat.md/**` design docs, root `README.md`/`CHANGELOG.md`, and catalog data in the repository.
- **runtime-probed** - none. No run was executed.
- **historical** - earlier `prompt_results/` audits. The prior report in this folder is treated only as a lead list, never as current truth.

## Overall verdict: **Partially functional**

Every product surface has at least one real persisted quality truth, a Night writer and a live outlet gate, so the cascade is not "Not functional". But several required properties are not complete: sticky pest contamination is refused only on the grain-haul path, combustion-risk forage can still be consumed as feed, produce holding loss is priced from caller-declared temperature/RH, and a missed processor pickup leaves an uncollectible receivable. One advertised schema field (`HerdState.pickupMisses`) has no writer.

### Technical-support result: **Partially functional**

The mechanism is real source-verified engine state, not advisory text:

- Grain moisture/wet-clock/mycotoxin/DON/grade are persisted on the lot (`src/farmbench/engine/state/storage-state.ts#InventoryLotState`) and written/read by the Night market pass (`src/farmbench/engine/market-system.ts#createMarketSystem`) and the sale-grade gate (`src/farmbench/engine/drying.ts#effectiveGradeForLot`).
- Milk tank temperature, dump share, SCC and grade are persisted on the herd and settled once by `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` for the processor and every alternate outlet.
- Egg lots are aged and stepped down by `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; contaminated lots are refused by `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` and cured only by `#disposeContaminatedEggs`.
- Forage lots carry moisture, quality, combustion risk and price factor; `src/farmbench/engine/forage.ts#advanceForageNight` spoils them and posts a balanced loss; `#forageLotSaleBlockReason` refuses unsafe bales at the forage sale.
- Produce/root lots decay at Night via `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; post-harvest graded lots decay via `src/farmbench/engine/postharvest.ts#advancePostharvestNight`.
- Flowers decay by vase life against the persisted flower grade, scaled by `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor`; cut and sale are gated by `#flowerCoolingGate`.
- Honey storage climate advances only at Night (`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` via `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`) and every honey outlet calls `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`.
- Fish pond health is settled at Night (`src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`); the harvested lot grade is persisted and the sole outlet `#sellFish` reads it, with `src/farmbench/engine/lender.ts#fishLienSaleGuard` as the collateral gate.

The gaps that keep it partial are listed under findings F-05-03 through F-05-11.

### Economic result: **Partially functional**

Most degradation is capitalised: the Night pass reduces `InventoryLotState.valueCents`, posts a matching `losses`/`inventory` ledger entry, and NAV falls because `src/farmbench/engine/scoring.ts#computeNav` sums the lot values. Cash outlets then apply grade discounts (canonical table `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`) or refuse the lot.

Two paths still let a degraded lot realise full value:

1. A pest-contaminated lot is refused only when hauled to the elevator (`src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`). `donate`, `sell_direct`, the insurance/salvage/collateral outlets and value-added processing never read `pestContaminated`, so contaminated grain can still be sold, transferred or donated as clean.
2. Produce holding loss is driven by caller-provided readings: the `hold_produce` action in `src/farmbench/tools/registry/storage.ts#storageToolEntries` writes `holdingTempC`/`holdingRhPct` straight into `storageQuality`, and `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` prices rot/chilling from them. An agent can declare ideal conditions and avoid the loss.

A third economic defect is on the balance sheet rather than the sale: a missed processor pickup cuts the scheduled payment but does not write off the receivable booked at sale, so the penalty survives as an uncollectible receivable and NAV stays overstated (F-05-11).

## Per-product verdicts

| Product surface | Verdict | Strongest reason |
|---|---|---|
| Grain / oilseed | Partially functional | Full wet-clock, mycotoxin, grade and elevator settlement; pest gate missing outside haul |
| Milk | Fully functional | Tank temperature, dump share, SCC and withdrawal settle once across processor and alternates |
| Eggs | Partially functional | Staleness and contamination work; the warm cold-chain branch has no writer of `holdingTempC` |
| Forage | Partially functional | Spoilage, combustion loss, capacity and sale refusal work; feed refusal does not |
| Produce / root | Partially functional | Night decay and post-harvest shelf life work; holding conditions are caller-declared |
| Flowers | Fully functional | Cooler gate at cut/hold/sale, vase-life decay, bunch/unit gates |
| Honey | Fully functional | Night storage climate, taint grade, hold at every outlet, paid recovery |
| Fish | Fully functional | Night pond health, persisted lot grade at the sole outlet, lien guard |
| Cross-outlet | Partially functional | Shared hold/residue gate is real; pest and sale-derived grain grade are not shared |

No product surface was found whose degradation has **no** live reader at a buyer: every one of the nine rows has at least one registered outlet that reads a persisted quality field. The defects are parity defects inside live readers (pest, effective grade, feed), not dead-end degradation.

## Highest-severity findings

| Id | Severity | Summary |
|---|---|---|
| F-05-03 | High | `pestContaminated` lot truth is enforced only on grain haul; other outlets launder it |
| F-05-04 | Medium | Egg cold-chain warm branch is unreachable because no egg-lot writer persists `holdingTempC` |
| F-05-05 | Medium | Produce Night loss is priced from caller-declared holding temperature/RH |
| F-05-06 | Medium | Combustion-risk forage is not hard-refused when consumed as feed |
| F-05-09 | Medium | Storage/cold-chain alerts carry no deadline (and forage alerts no enabling tool) |
| F-05-10 | Medium | Alternate outlets read the persisted grade but not the sale-derived effective grade |
| F-05-11 | Medium | A missed processor pickup leaves an uncollectible receivable and posts no loss |

Low findings: F-05-01 (still open), F-05-02 (still open), F-05-07, F-05-08.

## Coverage caveats

- No runtime replay: every verdict is source-derived from current `src/farmbench/**`. Determinism and 730-day termination are argued from the code's bounded counters and absolute-ordinal arithmetic, not observed.
- Sampling is product-by-product through the named anchors; not every one of the tens of thousands of engine lines was read.
- The prior report in this folder claimed "Fully functional" with two Low findings. It was read only to populate "Resolved since prior audit"; both of its findings are still open in current source.
- Honey "bottling" has no separate mechanic in current source: the sale hold is enforced at harvest, spot, neighbour, contract and cull outlets instead. This is recorded as a missing writer, not invented.
