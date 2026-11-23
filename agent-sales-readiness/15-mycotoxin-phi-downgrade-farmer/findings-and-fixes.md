# Findings and fixes — mycotoxin-phi-downgrade farmer

Severity-ranked findings from a source-verified audit of the wet-grain / PHI / residue sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher registration, work-order settlement, ledger/cash/receivables posting, buyer standing and the nightly market/storage systems. One fixed-seed (`--seed 1`) driver probe was attempted; its real outcome is recorded in the folder README. No live model provider was invoked and no probe result was fabricated. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `mycotoxinRiskIndex` sample-grade threshold is unreachable inside the catalog wet-holding window; spoilage prices the lot first. | 3, 7 |
| F-02 | Medium-High | `finishedGoodSaleBlock` is unwired; traceability is not a hard sale gate, only a 20% foreign-matter risk. | 5 |
| F-03 | **High** | No observation or enabling tool for PHI intervals, wet-held lots, residue status, lot grade or `sell_spot`. | 1–6 |
| F-04 | Medium | `settledLotPriceCents` can bypass the `sample` haircut when a lot's booked value exceeds the market quote. | 4, 8 |
| F-05 | Medium | Residue test is only reachable by committing to `sell_product`; no pre-test, single lot sampled, flat fine. | 6 |
| F-06 | Low | PHI has two divergent implementations; the zoned path hard-codes `phiViolated = false`. | 2 |
| F-07 | Info (Low) | Runtime probe intermittently unavailable (EIO / 9p); one seed-1 run succeeded but diverges from the committed baseline. | 8 |
| F-08 | Medium-High | No compliant-vs-wet-held/PHI counterfactual; baseline prose drifts from the committed artifact. | 7, 8 |
| F-09 | Info (works) | PHI→sample+violation, GRADE_DISCOUNTS→cash, residue rejection+fine+standing, caller-price rejection, cash/receivables/NAV settlement. | all |

---

## F-01 — High — mycotoxin sample-grade threshold is unreachable in the holding window

- **Evidence:** `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:411-431`) = `min(100, (moisture−14)·(temp−10)·hours·0.002)`; sell paths pass temp 20 °C and require risk ≥ 50 to set `grade: 'sample'` (`src/farmbench/tools/registry/markets.ts:428-436`; `src/farmbench/tools/registry/logistics.ts:718-724`). Reaching 50 needs `(moisture−14)·hours ≥ 2500` → ≈417 h at 20% moisture, ≈179 h at 28%. Corn's catalog allows only 24–48 h short-term holding at 13–15% safe moisture (`src/farmbench/catalog/data/grain-handling.json:9,18,20`). `siloHeatingRisk` fires at >20% moisture and >24 h (`src/farmbench/engine/storage-logistics.ts:306-321`) and the Night tick applies `siloHeatingLossBu` shrink (`src/farmbench/engine/market-system.ts:239-262,301-304`). [[lat.md/crops#Yield and harvest]]
- **Effect:** wet-held grain never reaches the documented `mycotoxinRiskIndex → sample grade at sale` penalty within a plausible season; it loses value through a different, unattributed Night shrink path. The persona's central wet-holding edge is effectively inert. A bin-entry analog (`grade: 'smoke_damaged'` at risk > 60, 10% lot debit — `src/farmbench/engine/bin-entry.ts:30-33,87-113`) is equally unreachable.
- **Fix:** recalibrate the 0.002 coefficient or lower the ≥50 / >60 thresholds so a 20–28% lot crosses `sample` inside 24–48 h; add a seed-1 property test that a 48 h wet-held lot settles below a dry control; decide whether grade dockage or Night shrink is the single authoritative wet-grain loss so the two do not double-count.

## F-02 — Medium-High — traceability is not a hard sale gate

- **Evidence:** `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:207-216`) is defined but has **no production caller** anywhere in `src/`. `traceabilityComplete` (`:179-198`) reaches settlement only via `traceable` → 20% `UNTRACEABLE_FOREIGN_MATTER_RISK` in `residueTestOutcome` (`:92,119-122`) and via `traceabilityLotId` display in `src/farmbench/tools/livestock/registry-livestock-sales.ts:344,706` (plus public re-exports `src/farmbench/public/engine.ts:863`, `engine-operations.ts:48`). [[lat.md/compliance-trade#Food safety]]
- **Effect:** an incomplete chain cannot by itself reject a sale; it only raises the chance of a residue/foreign-matter failure for tested products, and has no effect at all on crop grain sales. The docs describe a gate that does not exist in the shipped tree.
- **Fix:** call `finishedGoodSaleBlock` at the start of `sellLivestockProduct` and before `processed_*` sales in `sell_spot`/`sell_direct`, returning a domain `rejected` result with an `enablingTool`; add a seed-1 test that an untraceable finished lot posts no cash.

## F-03 — High — no observation or enabling tool for the persona's signals

- **Evidence:** `FieldObservation`/`buildObservation` (`src/farmbench/engine/observe.ts:667-707,936-973,1215-1246`) has no spray/PHI, wet-holding, residue, lot-grade or lot-moisture field; `herds` (`:708-748`) has no withdrawal field while only `apiary` does (`:757-759`). `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-307`) has `direct_sale`/`specialty_sale`/`contract_sale` but no `sell_spot` entry. `input-schema-fallbacks.ts` (`ALL_TOOL_ARG_KEYS:241`, `TOOL_ARG_KEYS_BY_NAME:11`) only exposes handler arguments, not uncomputed state. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/tools#Observations]]
- **Effect:** an agent cannot see whether a field is inside a PHI, which lots are wet-held or downgraded, or whether a herd is in withdrawal, before committing to a sale. It cannot plan the penalty-avoidance strategy the scenario is about.
- **Fix:** add `phiDaysRemaining`/`phiViolated` to `FieldObservation`, an `inventory` view with `grade`, `moisturePct`, `wetHoldingHours`, `mycotoxinRisk` and `traceabilityComplete`, and `withdrawalActive` on herds; add `PHI_ACTIVE`/`WET_LOT` alerts and a `spot_sale` opportunity with `tool: 'sell_spot'` and the engine grade-adjusted quote.

## F-04 — Medium — grade haircut can be bypassed by a high booked value

- **Evidence:** `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:139-183`) treats `lot.valueCentsPerUnit` as authoritative. When `explicitPerUnit > marketPrice` it sets `premiumSignalled` (`:165-169`) and returns `max(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`:170-178`), so the 15% `sample` haircut does not cap the price. Crop harvest lots always carry `valueCentsPerUnit = crop.base_price.amount_cents · settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1102-1104`). The live caller passes `grade: 'sample'` for PHI/mycotoxin lots (`src/farmbench/tools/registry/markets.ts:469-472`).
- **Effect:** a downgraded lot booked above the current quote can settle at its book value, so the grade penalty is not guaranteed to reduce cash even though the wiring is correct.
- **Fix:** cap `settledValueCentsPerUnit` by `gradeAdjustedMarketPriceCents` whenever `gradeDiscountRate(grade) > 0`, reserving the premium escape for explicit premium grades/factors; add a regression test with a `sample` lot booked above the quote.

## F-05 — Medium — residue test only via sale; single lot; flat fine

- **Evidence:** `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:98-172`) is called only from `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:270-281`); there is no standalone `test_residue`/food-safety read tool, `lots[0]` is the only sampled lot (`:269`), and the fine is the flat `RESIDUE_TEST_FINE_CENTS = 30_000` (`:86`) posted only when cash covers it (`:290-309`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- **Effect:** the agent must risk the sale and fine to learn an outcome it cannot pre-check; a multi-lot sale is judged on one lot; a broke farm records a violation without paying.
- **Fix:** add a read-only `get_food_safety_status` tool with a seeded outcome preview and `enablingTool: 'sell_product'`; evaluate all lots (or the worst) and scale the fine within caps; add a control-vs-treated seed-1 test.

## F-06 — Low — two divergent PHI implementations

- **Evidence:** default `standard` harvest computes `phiViolated` from completed spray work orders (`src/farmbench/engine/crop-completion.ts:861-882`) and downgrades to `sample` (`:1090-1091`). The `realism_v1` zoned path sets `const phiViolated = false; // blocked above; harvest here is post-PHI by construction` (`src/farmbench/engine/crop-zones.ts:828-829`) and derives `grade` from `recentFungicide` (`:1293,1323-1327`). [[lat.md/architecture#Rulesets and comparability]]
- **Effect:** PHI semantics differ by ruleset; an agent cannot transfer interval knowledge between them, and the zoned flag is misleading dead state.
- **Fix:** share one PHI helper between rulesets, remove the hard-coded `false`, and document in [[lat.md/compliance-trade#Application label checks]] which ruleset uses which gate.

## F-07 — Info (Low) — runtime probe intermittently unavailable; seed-1 result diverges from baseline

- **Evidence:** the brief and the reference audit record `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p `Input/output error` on every `bun` binary. In this session `bun` was not on PATH; `/workspace/.tools/bun` did run one `run --driver scripted_farm_year --seed 1` probe: 1460 ticks, `navCents` 21,601,967, `profitCents` +435,967, `profitable: true`, `finalHash` c67567c5…. The committed `docs/reference/scripted-year-baseline.json:17-24` instead has seed 1 `profitCents −509,040`, terminal NAV 24,908,960, hash 5d7456c8…. [[lat.md/validity-evidence#Archive and drift comparison]]
- **Effect:** the environment cannot reliably reproduce a fixed-seed probe, and the one successful run is not configuration-comparable to the committed artifact, so runtime confirmation of penalty settlement is unavailable; findings rest on source + artifacts.
- **Fix:** pin a `bun` path and the `reference:year` (`allFields: true`) flags in the harness, retry EIO reads/writes, and document the exact command that reproduces the committed baseline; treat a single divergent run as a reproducibility finding, never as a penalty proof.

## F-08 — Medium-High — no compliant-vs-breach counterfactual; baseline prose drift

- **Evidence:** no driver/scenario varies spray timing or wet holding; the scripted driver settles one lot (`docs/reference/scripted-year-baseline.json:22,32,42`). Seed 1 is `profitable: false` (−509,040) while seeds 2/3 are profitable (+1,291,763 / +1,631,003) (`:17-43`), but [[lat.md/validity-evidence#Baselines]] prose says the script is profitable on "one of the three seeds". [[lat.md/validity#Calibration and performance]] requires counterfactual/exploit evidence; none isolates these penalties. [[lat.md/validity-evidence#Baselines]] also states `scripts/check-reference-year.ts` enforces no profitability floor.
- **Effect:** the persona's payoff (avoidance costs/benefits real money) is unproven; a 15% haircut is small against the ~$5k–$16k seed-to-seed NAV swing, and no published score target exists for a penalty-avoiding agent.
- **Fix:** add a `phi_wet_grain_counterfactual` driver with compliant / PHI-breached / wet-held arms on seed 1, commit each arm's profit/NAV/grade, assert `compliant > breached` and `compliant > wetHeld`, and reconcile the baseline prose with the artifact.

## F-09 — Info (verified working, no fix required)

- PHI at harvest sets `grade: 'sample'` and records `kind: 'spray_label'` (`src/farmbench/engine/crop-completion.ts:861-882,1090-1091,1259-1284`). [[lat.md/compliance-trade#Application label checks]]
- `GRADE_DISCOUNTS['sample'] = 0.15` is applied by `qualityAdjustedPriceCents` and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:22-69,109-192`), with live callers in `sell_spot`, haul/elevator, direct, specialty and forward settlement (section 4 traces). [[lat.md/marketing-channels#Elevator and freight]]
- Residue failure through `sell_product` returns `RESIDUE_REJECTED`, posts a $300 `fines`/`cash` entry and drops `livestock_buyer` standing by 10 (`src/farmbench/tools/livestock/registry-livestock-sales.ts:270-348`). [[lat.md/compliance-trade#Food safety]]
- Caller price marks are rejected: `sell_product` returns `INVALID_SALE` for any price arg (`registry-livestock-sales.ts:156-168`); `sell_spot` uses `counterpartySalePriceCents` (`src/farmbench/tools/registry/markets.ts:200-210`); `settledLotPriceCents` documents no caller-supplied price (`market-sale-paths.ts:101-108`). Specialty/forward/haul sites also report ignored caller prices (`markets-specialty.ts:735-778`; `logistics.ts:624,975`).
- `sellSpotLot` posts to cash or receivables and decrements the same lot id (`src/farmbench/engine/markets.ts:376-465`); NAV is published in `buildObservation.finance.navCents` (`observe.ts:1243-1245`); the clock is 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-01** — recalibrate `mycotoxinRiskIndex`/the ≥50 threshold so wet-held grain can actually reach `sample` inside the holding window; otherwise the persona has no mechanic to practice.
2. **F-03** — expose PHI, wet-lot, residue and grade state plus a `sell_spot` enabling opportunity so the agent can perceive and act on the penalties.
3. **F-04, F-02** — make the grade haircut unconditional for discount grades and make `finishedGoodSaleBlock` a real acceptance gate, so documented penalties always reach cash.
4. **F-08** — add the seed-1 compliant-vs-breach/wet counterfactual and reconcile the baseline prose; prove the payoff in NAV/cash.
5. **F-05, F-06** — add a food-safety pre-check tool, sample all lots, and unify the two PHI paths.
6. **F-07** — pin the probe path/flags and re-run the counterfactual once runtime is reproducible; keep Info/Low until then.
