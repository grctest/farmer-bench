# Findings and fixes — wool-fish-carcass-grading farmer

Severity-ranked findings from an original, source-verified audit of the animal-product grade/yield sales loop against the current tree. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; no live model provider was used. The single fixed-seed probe was blocked by shared-mount EIO, so runtime claims rest on source and the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Wool and graded-carcass lots are still hardcoded `grade:'A'`; the now-live grade multiplier cannot change their price. | 2, 3, 5, 7 |
| F-02 | Medium-High | Dressing yield is a fixed 0.62/0.74/0.72 literal with no state; no two lots can differ in yield under `--seed 1`. | 6, 7 |
| F-03 | Medium | Fish is off-catalog and `sellFish` prices from lot book value, bypassing the engine quote path. | 2, 4 |
| F-04 | Medium | `fishGrade` is absent from `fishPondStatus`, `buildObservation` and `get_fish_pond_status`; thresholds are unpublished. | 1, 4 |
| F-05 | Medium | `WOOL_CENTS_PER_LB` sets book value only; a catalog repricing would create a phantom gain/loss. | 3 |
| F-06 | Medium | Processor transport payout is still caller-controlled (`careful` → +2%, `poor` → −10%). | 6 |
| F-07 | Medium | No animal-grade scenario or NAV attribution; seed-1 reference is crop-only and unprofitable. | 8 |
| F-08 | Info (works) | Verified: fish grade→lot→cash, all-lot grade multiplier, catalog-derived weight bands, rejection, receivables, NAV/buyer standing, caller-price rejection. | all |
| F-09 | Info | Fixed-seed probe unreproducible (shared-mount EIO); no result fabricated. | all |

---

## F-01 — High — wool and carcass grades are hardcoded `A`

- **Evidence:** `shearWool` writes `grade: 'A'` at `src/farmbench/engine/animal-enterprises.ts:183`; `process_livestock` writes `grade: 'A'` at `src/farmbench/tools/registry/animal-care.ts:973`. The live pricing chain is `lotQualityMultiplier` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:323-337` (`gradeMultiplier(lot.grade)`) → `productQualityMultiplier` (`:338-346`) → `baseRevenueCents` (`:704-710`). A `src/`-wide search finds no non-`A` writer for `productId:'wool'` or `'graded-carcass'`. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** the persona's core "grade sets animal-product value" edge is inert for two of its three products: a neglected flock and a well-kept flock, or two carcasses of different quality, settle at the same per-unit price. The multiplier works, but nothing ever changes its input.
- **Fix:** add a state-derived `woolGrade(herd, clip)` (health/care/housing) and a carcass grade from processor weight/welfare; write both into the lot `grade` at the two mint sites above; add a seeded assertion that an `A` and a `C` wool/carcass lot produce different `revenueCents` through `sellLivestockProduct`. [[lat.md/catalog-domains]]

## F-02 — Medium-High — dressing yield has no state

- **Evidence:** the only dressing fractions are literals in `send_to_processing`: `0.62` for feedlot (`src/farmbench/tools/registry/markets.ts:1031`), `0.74` for swine (`:1035`), `0.72` for broiler (`:1039`). `src/farmbench/tools/livestock/registry-livestock-depth.ts:109-120` holds a separate 0.74 book-value helper. A `src/`-wide search finds no `dressingYieldPct` field or lot/observation entry, and the payout at `markets.ts:1112-1115` applies `deliveryAcceptance.priceMultiplier * transportMultiplier` with no `gradeMultiplier`. [[lat.md/enterprise-economics]]
- **Effect:** under `--seed 1` there are no lots with different yields to compare, so stage 7's required price gap is unobservable and unachievable; welfare or transport arguments can confound any apparent difference.
- **Fix:** persist a bounded state-derived `dressingYieldPct` on the herd/lot seam, surface it in `get_fish_pond_status`-style reads and `buildObservation`, drive both processing payouts from it, and apply `gradeMultiplier` there too. Add a counterfactual test asserting different `welfareAdjustedPayoutCents` for the same head count at different yields.

## F-03 — Medium — fish is off-catalog and bypasses the quote path

- **Evidence:** no `fish` product exists under `src/farmbench/catalog/data/products/**`; `sellLivestockProduct` returns `UNKNOWN_ID` for a non-livestock/unknown product (`registry-livestock-sales.ts:228-233`). Fish is priced from `FISH_CENTS_PER_LB` and `FISH_GRADE_MULTIPLIER` at harvest (`animal-enterprises.ts:31-36,558-560`) and resold at lot value by `sellFish` (`:705-724`). `settledLotPriceCents` (`market-sale-paths.ts:109-194`) is used by crop channels (e.g. `markets-tool-sell-spot.ts:435`), not by `sellFish`. [[lat.md/catalog-domains]]
- **Effect:** fish value is real cash but source-constant-driven rather than catalog-quoted; an agent trying the general `sell_product` tool for fish gets `UNKNOWN_ID` and must discover the dedicated `sell_fish` tool (`crop-animal-expansion.ts:498-530`).
- **Fix:** add a catalog `fish` product with provisional price/provenance, route `sellFish` through `settledLotPriceCents`, and keep `sell_fish` as an alias that reports the resolved catalog quote. [[lat.md/validity#Calibration and performance]]

## F-04 — Medium — projected fish grade is not observable

- **Evidence:** `fishPondStatus` (`animal-enterprises.ts:207-225`) returns days growing, survival, health and harvest readiness but no grade; `fishGrade` is called only by `harvestFishPond:557`. `get_fish_pond_status` (`crop-animal-expansion.ts:534-558`) publishes economics constants but not the 85/70 thresholds at `animal-enterprises.ts:48-51`. `buildObservation` alert assembly has no pond-grade alert. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot see the grade it is trying to improve before harvest, cannot tell that care moves it, and must reverse-engineer the hidden health thresholds from source.
- **Fix:** add `projectedGrade: fishGrade(pond.healthPct)` and `gradeThresholds` to `fishPondStatus` and `get_fish_pond_status`, and add a `POND_GRADE_DOWNGRADE` observation alert with `enablingTool:'manage_fish_pond'` when health drops below 85.

## F-05 — Medium — `WOOL_CENTS_PER_LB` is book value, not payment

- **Evidence:** `WOOL_CENTS_PER_LB = 113` (`animal-enterprises.ts:22`) is read only at `:165` to set `lot.valueCents`; cash comes from `product.base_price.amount_cents` in `sellLivestockProduct` (`registry-livestock-sales.ts:704-710`) with book value credited/removed by `bookValueCents` (`:763-785,850-869`).
- **Effect:** the two values coincide today; a future catalog repricing would post a phantom gain/loss on every wool sale instead of a clean price change, breaking settlement auditability.
- **Fix:** have `shearWool` read the catalog wool price (or delete the constant), and add a test that a catalog price change flows to both book value and realized cash. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-06 — Medium — caller-controlled processor transport payout

- **Evidence:** `send_to_processing` reads `transport`/`transportCondition` from the caller at `src/farmbench/tools/registry/markets.ts:1051-1052` and applies `careful → 1.02`, `poor → 0.9` at `:1067-1072`, multiplied into the real receivable at `:1112-1115`. The canonical `transportWelfare` path (`livestock-welfare.ts:285-330`) is available but this route does not call the floor-enforcing `processorTransportSettlement` (`livestock-processing.ts:595-628`). [[lat.md/validity]]
- **Effect:** an agent can choose `careful` unconditionally for a 2% uplift on a real receivable; the payout is not fully state-derived even though the processor acceptance gate itself is.
- **Fix:** derive transport condition from a paid, engine-rolled haul outcome; route through `processorTransportSettlement` with the herd's `herdWelfare().score`; add an exploit test that argument-only uplift cannot raise cash.

## F-07 — Medium — no grade-attributed season evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records only NAV/profit/hash/harvested lots (seed 1 −470,673, `profitable:false`), no wool/fish/carcass lots or grade fields; `scripted.ts` has no animal-grade driver. NAV attributes lot values as an undifferentiated total (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/zone-observability.ts#lotNavLines`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** the committed artifact cannot show that grading or yield management pays, and the persona cannot be scored on its own premise.
- **Fix:** add an `animal_product_grading` mechanic scenario/driver that shear-processes-harvests-sells graded lots, publish its cash/NAV deltas in the baseline, and add per-product grade NAV buckets.

## F-08 — Info (verified working, no fix required)

- Fish grade is genuinely live: `fishGrade` (`animal-enterprises.ts:198-204`) → `harvestFishPond:557-560` → lot `valueCents`/`grade` (`:577-587`) → `sellFish:682-738` posts `cash`/`livestock_sales` and resyncs `finance.cashCents`. Nightly pond health/growth is wired through `advanceAquacultureNight` (`:272-365`) and `src/farmbench/engine/systems.ts:15`.
- `GRADE_MULTIPLIERS` is now derived from the single canonical `GRADE_DISCOUNTS` table (`market-sale-paths.ts:22-37,209-217`), and `gradeMultiplier` is applied to all livestock product lots (`registry-livestock-sales.ts:323-346`).
- Caller prices are rejected via `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:132-142,214-227`) and by `sell_spot` (`markets-tool-sell-spot.ts:132-144`); `sell_fish` takes only a quantity (no price argument).
- Processor rejection is real: `processorDeliveryAcceptance` is called at `markets.ts:1084` and returns `DELIVERY_REJECTED` before any receivable (`:1097-1111`); accepted payouts post `receivables` (`:1146-1162`) collected by `market-system.ts` collection hooks. Buyer standing moves via `recordSaleReputation` (`registry-livestock-sales.ts:877-896`) and residue failures (`:374-439`); graded lots reach NAV through `zone-observability.ts#lotNavLines`.
- Four-phase/365-day clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring are intact. [[lat.md/simulation#Phase clock]]

## F-09 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** one `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` attempt exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/archive-run.ts"`; three `--seed 1` noop retries failed with EIO on `report.ts`/`verify-run.ts`. The shared brief documents the same 9p-mount failure mode. No live model provider was invoked.
- **Effect:** no dispatcher-observed grade sale, receivable or NAV delta could be recorded; all findings are source-verified and artifact-backed.
- **Fix:** restore stable filesystem reads for `bun`/CLI, re-run the seed-1 dispatcher probe, then attach a transcript showing an `A` vs `C` wool/carcass sale cash delta before treating the grade edge as runtime-confirmed. [[lat.md/validity#Publication gates]]

## Resolved since v1

- **v1 F-02 (fish care tool could not carry `pondId`):** current `input-schema-fallbacks.json` lists `manage_fish_pond: ["action","pondId"]`, `harvest_fish_pond` and `stock_fish_pond` with `pondId`; the tool reads it at `src/farmbench/tools/registry/crop-animal-expansion.ts:573`. `harvest_fish_pond` now also books its own work order at `:442-460`.
- **v1 F-05 (divergent grade tables / non-`A` bands dead):** `GRADE_MULTIPLIERS` is derived from `GRADE_DISCOUNTS` at `src/farmbench/engine/market-sale-paths.ts:209-217`, and `gradeMultiplier` is applied to every livestock lot at `src/farmbench/tools/livestock/registry-livestock-sales.ts:323-337`. The residual is F-01 (no varying grades are ever written), not dead multiplier code.
- **v1 F-06 (caller-controlled acceptance weight bands):** `send_to_processing` now derives `minWeightKg`/`maxWeightKg` from the animals catalog at `src/farmbench/tools/registry/markets.ts:1087-1092`; only the separate transport multiplier remains caller-controlled (F-06).
- **v1 F-09 / doc drift:** `lat.md/validity-evidence.md:11` and `docs/reference/scripted-year-baseline.json:14-44` now agree (seed 1 unprofitable at −470,673).
- **v1 F-10 fish-grade cash path:** re-verified live at `animal-enterprises.ts:557-560,705-724` (kept as part of F-08, not reported open).

## Recommended fix order

1. **F-01** — emit real wool/carcass grades; without varying grades the whole grade edge stays inert.
2. **F-02** — persist and settle a state-derived dressing yield; wire it into both processing payout paths.
3. **F-03, F-04** — put fish on the catalog/quote path and expose projected grade plus thresholds in tools and observation.
4. **F-05, F-06** — collapse the wool constant and remove the caller-controlled transport uplift.
5. **F-07** — publish a seeded animal-grade scenario with cash/NAV attribution.
6. **F-09** — restore fixed-seed runtime and re-run the probe; F-08 needs no code change.
