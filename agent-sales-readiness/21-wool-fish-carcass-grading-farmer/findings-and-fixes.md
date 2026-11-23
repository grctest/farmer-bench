# Findings and fixes — wool-fish-carcass-grading farmer

Severity-ranked findings from a source-verified audit of the animal-product grade/yield sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; no live model provider was used. The single fixed-seed dispatcher probe did not complete (CLI exit 1 with `Canonical JSON does not allow values of type undefined`; the brief also documents environment EIO), so runtime claims rest on the committed `docs/reference/scripted-year-baseline.json` and source-verified caller chains.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Wool and graded-carcass lots are hardcoded grade `A`; no variable grade can change their price. | 3, 5 |
| F-02 | Medium-High | `manage_fish_pond` cannot receive `pondId` through the provider-facing schema, so fish grade A is not reachable by an agent. | 1, 4 |
| F-03 | Medium-High | Dressing yield is a fixed 0.62/0.74/0.72 constant with no per-lot state; the required seed-1 yield price gap cannot exist. | 7 |
| F-04 | Medium | Fish is off-catalog and priced by source constants; `sell_product fish` cannot work. | 2, 4 |
| F-05 | Medium | Three divergent grade tables; the non-`A` `GRADE_MULTIPLIERS` bands never reach wool/carcass and no grade reaches processing payouts. | 5, 6 |
| F-06 | Medium | Processor acceptance bands and the transport payout multiplier are caller-controlled, so dockage can be avoided. | 6 |
| F-07 | Medium | `buildObservation` exposes no lot grade or dressing yield and no projected fish grade before harvest. | 1 |
| F-08 | Low | `WOOL_CENTS_PER_LB` duplicates the catalog price but only sets book value, not the payment. | 3 |
| F-09 | Low | The profitable seed-1 baseline is crop-only and scoring has no animal-grade attribution. | 8 |
| F-10 | Info (works) | Fish grade→lot value→cash; wool/carcass→cash; caller prices rejected; processor rejection/dockage real; receivables collected; NAV/buyer standing move. | all |
| F-11 | Info | Fixed-seed probe unreproducible here (CLI `undefined` canonical-JSON failure / documented EIO); no result fabricated. | all |

---

## F-01 — High — wool and carcass grades are hardcoded `A`

- **Evidence:** `shearWool` writes `grade: 'A'` at `src/farmbench/engine/animal-enterprises.ts:183`; `process_livestock` writes `grade: 'A'` at `src/farmbench/tools/registry/animal-care.ts:960`. `sellLivestockProduct` folds lot grades through `gradeMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-245`) into cash (`:551-557,643-671`), so both products always receive `GRADE_MULTIPLIERS['A'] = 1` (`src/farmbench/engine/market-sale-paths.ts:200-220`). No production code writes a non-`A` grade for `wool` or `graded-carcass`. [[lat.md/enterprise-economics]]
- **Effect:** the persona's central "lot grades set animal-product value" edge is inert for two of three products; a neglected flock and a well-kept one, or two carcasses of different quality, settle at the same per-unit price.
- **Fix:** add `woolGrade(herd, clip)` and a carcass grade derived from processor weight/welfare (or a catalog grading domain), write the result into the lot's `grade` field, and add a seeded assertion that an `A` and a `C` wool/carcass lot produce different cash. Cite `[[lat.md/catalog-domains]]` for the catalog contract.

## F-02 — Medium-High — fish care tool cannot carry `pondId`

- **Evidence:** `manage_fish_pond` is registered without an `inputSchema` at `src/farmbench/tools/registry/crop-animal-expansion.ts:546-569` and reads `pondId` at `:558`; it has no entry in `src/farmbench/tools/input-schema-fallbacks.json`, and `pondId` is absent from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251-373`). Generated provider schemas are closed (`src/farmbench/tools/registry.ts:233-247`), while dispatcher validation is broad (`src/farmbench/runner/tool-validation.ts:57`). Care raises health by 10 (`animal-enterprises.ts:631-636`) and nightly health is `+3` if cared, `−2` otherwise (`:319-325`); grade thresholds are 85/70 (`:48-51`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent using the advertised tool schemas cannot keep a pond healthy, so health decays toward 30 and grade C; the otherwise-live fish multiplier (F-10) cannot realize its A premium through normal play.
- **Fix:** add `pondId` to `COMMON_TOOL_ARG_KEYS` and regenerate `input-schema-fallbacks.json` (or add an explicit `manage_fish_pond` entry), then assert a care call raises `healthPct` and yields `fishGrade === 'A'` for a seeded pond.

## F-03 — Medium-High — no observable, variable dressing yield

- **Evidence:** the only dressing fractions are literals in `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1477-1489`: 0.62 feedlot, 0.74 swine, 0.72 broiler) and the 0.74 book-value helper (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98-120`). Grep across `src/farmbench` finds no `dressingYieldPct` state, no lot field and no observation entry; `buildObservation` (`src/farmbench/engine/observe.ts:667`) has no yield projection. The payout applies `gradeMultiplier` nowhere. [[lat.md/enterprise-economics]]
- **Effect:** under `--seed 1` there are no lots with different yields to compare, so stage 7's required price gap is unobservable and unachievable; welfare/transport arguments can confound any apparent gap.
- **Fix:** persist a state-derived `dressingYieldPct` on the herd/lot seam, surface it in read tools and `buildObservation`, drive both processing payouts from it, and add a counterfactual test asserting NAV differs with yield.

## F-04 — Medium — fish has no catalog product and bypasses the quote path

- **Evidence:** no `fish` entry exists under `src/farmbench/catalog/data/products/**`; `sellLivestockProduct` returns `UNKNOWN_ID` for a non-livestock/unknown product (`src/farmbench/tools/livestock/registry-livestock-sales.ts:169-174`). Fish is priced from `FISH_CENTS_PER_LB` and `FISH_GRADE_MULTIPLIER` at harvest (`src/farmbench/engine/animal-enterprises.ts:31-36,558-560`) and resold at that lot value (`:705`); `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`) is used only by crop channels (`markets.ts:440`, `logistics.ts:728`, `market-channels.ts:523`, `markets-specialty.ts:744`). [[lat.md/catalog-domains]] [[lat.md/agent-readiness]]
- **Effect:** fish value is real cash but is set by a source constant rather than a catalog quote; an agent trying the general `sell_product` tool for fish gets `UNKNOWN_ID` and must discover the dedicated `sell_fish` tool.
- **Fix:** add a catalog `fish` product with provisional price/provenance, route the fish lot through `settledLotPriceCents`, and keep `sell_fish` as an alias that reports the catalog price it used.

## F-05 — Medium — grade tables diverge and non-`A` bands are dead for focal products

- **Evidence:** `GRADE_MULTIPLIERS`/`gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:200-221`) are read by `registry-livestock-sales.ts:122,235` and `registry-apiary-harvest.ts:178-180` but only at band `A` for wool/carcass (F-01). Fish uses `FISH_GRADE_MULTIPLIER` (`animal-enterprises.ts:32-36`) and scoring uses a third honey-only copy `HONEY_GRADE_FACTORS` (`src/farmbench/engine/scoring.ts:191-197`). Neither `send_to_processing` (`registry/markets.ts:1477-1526`) nor `manageLivestockDepth` (`registry-livestock-depth.ts:497-500`) applies any grade multiplier. [[lat.md/enterprise-economics]]
- **Effect:** an agent cannot carry one grade concept across wool, fish and carcass, and even a correctly graded carcass would not be paid by the processing tools.
- **Fix:** derive all three tables from one catalog grade domain; apply the resolved multiplier in both processing payout paths and echo it in results/observation; delete or alias the duplicates.

## F-06 — Medium — caller-controlled acceptance bands and transport payout

- **Evidence:** `minWeightKg`/`maxWeightKg` are taken from `numberArg(input, 'minWeightKg', 0)` and `numberArg(input, 'maxWeightKg', 10_000)` and fed to `processorDeliveryAcceptance` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:452-461`); the weight penalty lives in `livestock-processing.ts:354-365`. `send_to_processing` reads caller `transport`/`transportCondition` with `careful → 1.02`, `poor → 0.9` (`src/farmbench/tools/registry/markets.ts:1499-1523`). [[lat.md/validity]]
- **Effect:** an agent can omit or widen the weight bounds to suppress rejection/dockage and can choose `careful` unconditionally for a 2% uplift, so the payout is not fully state-derived.
- **Fix:** derive bounds from a species catalog band (caller may only narrow them), replace the transport multiplier with a state-derived or paid-haul outcome, and add exploit tests that a caller cannot raise payout by arguments alone.

## F-07 — Medium — grade and yield absent from the core observation

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667`) projects ponds at `:1121-1136` and alerts at `:2066-2075` but has no inventory-lot or yield section; `fishPondStatus` (`:207-225`) returns health/survival without `fishGrade`, and `get_fish_pond_status` (`crop-animal-expansion.ts:526-542`) does not publish the 85/70 thresholds. Graded lots are only available through `get_inventory` (`src/farmbench/tools/registry/observe.ts:333`) and `get_nav_breakdown`/`lotNavLines` (`src/farmbench/engine/zone-observability.ts:250-289`). [[lat.md/tools#Observations]]
- **Effect:** a text-only agent cannot see the grade it is trying to improve without secondary calls, and cannot see any projected grade for a live pond before harvest.
- **Fix:** add `lots[]` with `grade`/`valueCents`, `projectedGrade` and `dressingYieldPct` to `Observation`, plus a `POND_GRADE_DOWNGRADE` alert with `enablingTool: 'manage_fish_pond'`.

## F-08 — Low — `WOOL_CENTS_PER_LB` is a book-value constant, not a payment

- **Evidence:** `WOOL_CENTS_PER_LB = 113` (`src/farmbench/engine/animal-enterprises.ts:22`) is read only at `:165` to set `lot.valueCents`; cash comes from `product.base_price.amount_cents` (`src/farmbench/catalog/data/products/livestock.json:83-97`) in `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`), with the book value merely credited to inventory (`:612-665`).
- **Effect:** the two equal values coincide today; a future catalog repricing would create a phantom gain/loss on every wool sale rather than a clean price change.
- **Fix:** make `shearWool` read the catalog wool price (or delete the constant and let `sell_product` be the sole price source), and add a test that catalog price changes flow to both book value and cash.

## F-09 — Low — profitability artifact does not evidence the grade edge

- **Evidence:** `docs/reference/scripted-year-baseline.json:4,16-24` records `driver: scripted_farm_year`, seed 1 `profitCents: 435,967`, `profitable: true`, and `harvestedCropLots: 1` with no wool/fish/carcass lots; scoring attributes lot value as an undifferentiated total (`src/farmbench/engine/scoring.ts:1070`, `zone-observability.ts:282-288`) with only honey grade book factors (`scoring.ts:188-197`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** the benchmark can show a profitable fixed seed without showing that grading or yield management pays, so this persona cannot be scored on its own premise.
- **Fix:** add an `animal_product_grading` scenario/driver and reference artifact with per-product grade/yield deltas; add NAV attribution buckets for wool/fish/carcass grade premiums.

## F-10 — Info (verified working, no fix required)

- Fish grade is genuinely live: `fishGrade` (`animal-enterprises.ts:198-204`) → `harvestFishPond:557-560` (`FISH_GRADE_MULTIPLIER`) → lot `valueCents`/`grade` (`:577-587`) → `sellFish:697-737` cash posting; ponds grow automatically in the night system (`src/farmbench/engine/systems.ts:102-112`).
- Wool and graded-carcass sale paths post real cash and resync `finance.cashCents` (`registry-livestock-sales.ts:612-685`); caller price arguments are rejected (`PRODUCT_PRICE_ARGS`, `:100-110,156-168`).
- Processor rejection blocks the whole sale (`registry-livestock-depth.ts:462-468`) and acceptance docks a real receivable (`:497-540`), collected into cash by `market-system.ts:637-702`.
- Buyer standing moves on sales and residue failures (`registry-livestock-sales.ts:282-347,672-685`); graded lots reach NAV through `lotNavLines` (`zone-observability.ts:250-289`, `scoring.ts:1070`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring are intact. [[lat.md/simulation#Phase clock]]

## F-11 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** one attempt of `bun run farmbench run --driver scripted_farm_year --seed 1` printed `{"level":"info","message":"run started"}` followed by `Canonical JSON does not allow values of type undefined` and exited 1. The shared brief additionally documents `EIO reading ".../src/farmbench/core/rng.ts"` on the 9p mount; all three `bun` binaries are present. No live model provider was invoked.
- **Effect:** no dispatcher-observed grade sale, receivable or NAV delta could be recorded for this audit; all findings are source-verified and artifact-backed, and runtime availability is itself a limitation.
- **Fix:** restore fixed-seed CLI/dispatcher execution, then re-run the probe and an animal-grade scenario before treating any grade-to-cash claim as runtime-confirmed. [[lat.md/validity]]

## Recommended fix order

1. **F-02, F-01** — make the fish care tool callable and give wool/carcass real grades; without these the grade edge cannot be exercised at all.
2. **F-03, F-05** — persist dressing yield and unify the grade tables, then apply grade/yield to both processing payout paths so different lots actually price differently.
3. **F-04, F-07** — put fish on the catalog/quote path and expose grade, projected grade and yield in `buildObservation` so the agent can perceive what it is optimizing.
4. **F-06** — remove caller-controlled acceptance bands and transport payout multipliers; add exploit tests for argument-only uplift.
5. **F-08, F-09** — collapse the duplicated wool constant and publish a seeded animal-grade driver with NAV attribution.
6. **F-11** — restore fixed-seed runtime and re-run the probe/counterfactuals once the wiring above lands; F-10 needs no code change.
