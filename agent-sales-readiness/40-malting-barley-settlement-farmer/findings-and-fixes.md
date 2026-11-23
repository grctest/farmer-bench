# Findings and fixes — malting barley settlement farmer

Severity-ranked findings from a source-verified audit of the spec-driven malting sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. One fixed-seed CLI probe ran successfully but covered corn; the malting driver was rejected before dispatch, so no seeded in-spec/out-of-spec cash delta is claimed. Profit context comes from the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Specialty claim ignores harvested `grade`/`cumulativeQuality`; a feed-graded low-quality lot can be paid the malting premium. | 2, 5 |
| F-02 | **High** | Caller-supplied protein/moisture/germination accepted when the lot has no harvest report; tests exercise the mint of a "malting" claim. | 2, 5 |
| F-03 | **High** | Caller-supplied `discountCents` is an unclamped subtractive price term in feed settlement. | 4 |
| F-04 | Medium | `sell_spot` omits the 150¢/bu premium applied by the other two grain-sale tools; premium stacking is uncalibrated. | 3 |
| F-05 | Medium | No seeded 365-day malting probe/driver; CLI rejects `malting_contract_year` and the accepted driver only grows corn. | 7, 8 |
| F-06 | Medium | Specialty premium settlement never records buyer standing, unlike spot and elevator sales. | 8 |
| F-07 | Low | No pre-sale protein/quality observation or guaranteed specialty opportunity in the eight-item slice. | 1, 6 |
| F-08 | Low | Validity/agent-readiness/README prose contradicts the committed profitable baseline and the enforced 1-cent floor. | 8 |
| F-09 | Info (works) | Premium and discount are live, state-derived, caller-price-rejecting and settle real cash/NAV. | 3, 4, 8 |
| F-10 | Info (probe limitation) | Seed-1 probe executed without the anticipated EIO but on corn; malting driver CLI-rejected; single-run evidence only. | 7 |

---

## F-01 — High — specialty claim bypasses harvested quality

- **Evidence:** `maltingBarleyQuality` requires `cumulativeQuality >= 0.75` for acceptance (`src/farmbench/engine/crop-quality.ts:685-702`) and harvest writes a `feed` grade when it fails (`src/farmbench/engine/crop-completion.ts:916-943,1104-1115`). `maltingContractClaimStatus` checks only protein/moisture/germination (`src/farmbench/engine/specialty-contracts.ts:270-309`), and `settle_specialty_contract` builds `specsMet` from those three alone (`src/farmbench/tools/registry/markets-specialty.ts:843-863`), then reports `grade: specsMet ? 'malting' : 'feed'` at `:933` without consulting `lot.grade`. `settle_elevator` instead uses `specsMet = lot.grade === 'malting'` (`src/farmbench/tools/registry/logistics.ts:807-821`).
- **Effect:** a stressed barley lot graded `feed` at harvest but carrying in-band protein is re-labelled `malting` and paid `price + 150¢/bu` through the specialty tool, while the same lot is paid feed through the elevator. The spec-to-price mapping is not purely state-derived, violating the persona's core requirement. [[lat.md/crops#Crop quality and rotation memory]]
- **Fix:** require `lot.grade === 'malting'` (or recompute `maltingBarleyQuality` with the stored `cumulativeQuality`) before setting `specsMet`; keep the harvested grade in settlement data; add a seed-fixed test where a low-quality, in-protein lot settles as feed through both tools.

## F-02 — High — caller-declared malting spec is accepted without a harvest report

- **Evidence:** when `harvestReport.proteinPct`, `lot.moisturePct` and report/seed germination are absent, the claim falls back to `input['proteinPct']`, `input['moisturePct']`, `input['germinationPct']` (`src/farmbench/tools/registry/markets-specialty.ts:844-860`). `tests/unit/runner/protection-harvest-dispatcher.test.ts:593-628` stages a report-less 1,000 bu barley lot, sends `priceCentsPerUnit:700` plus caller specs, and expects `OK` with `grade:'malting'`; `tests/unit/tools/wave-b-premiums.test.ts:176-219` repeats the pattern. Only when a report exists are caller marks ignored (`tests/unit/engine/ip-identity-state-gates.test.ts:329-350`). `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:291-298`).
- **Effect:** the agent can manufacture an in-spec claim on an ungraded lot. The price mark is correctly rejected, but the *spec* that selects the price is not, so the premium is not reliably earned by managing nitrogen. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Fix:** reject claims lacking persisted spec with `MALTING_SPEC_REQUIRED`; never read caller spec fields for settlement, and list any provided ones in `ignoredArgs`. Extend the economic-integrity test to assert a caller `proteinPct:11` cannot turn a report-less lot into a malting payout.

## F-03 — High — unclamped caller `discountCents` in feed settlement

- **Evidence:** `maltingBarleySettlementCents` subtracts `discountCents` from the feed price (`src/farmbench/engine/specialty-contracts.ts:326-332`). `settle_specialty_contract` supplies `discountCents: numberArg(input,'discountCents',0)` (`src/farmbench/tools/registry/markets-specialty.ts:914`), and `discountCents` is published in the fallback schema (`src/farmbench/tools/input-schema-fallbacks.json:1`, `/tools/settle_specialty_contract`). The IP branch uses the same input as a subtractor at `:780-784,817-820`. `numberArg` does not clamp sign or magnitude (`registry-types.ts:291-298`); no test covers a negative discount (`tests/unit/tools/economic-integrity.test.ts:188-214` covers only `priceCentsPerUnit`).
- **Effect:** on an out-of-spec lot a caller can pass `discountCents: -1_000_000` and be paid `quantity * (feedPrice + 1_000_000)`, or pass a huge positive value to zero the payout. This is a caller-controlled price term in a path documented as engine-marked. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Fix:** ignore `discountCents` for malting (the 40¢ feed discount is already engine-derived) or clamp it to a published band and report the applied value; add a regression test proving a negative discount cannot move cash above the engine feed quote.

## F-04 — Medium — premium path depends on which sale tool is called

- **Evidence:** `MALTING_PREMIUM_CENTS_PER_BU = 150` / `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` are defined at `src/farmbench/engine/market-sale-paths.ts:194-196` and applied by `markets-specialty.ts:905-916` and `src/farmbench/tools/registry/logistics.ts:801-827`. `sell_spot` prices only from `settledLotPriceCents` and certification (`src/farmbench/tools/registry/markets.ts:440-480,515-538`) with no premium constant. The harvest `maltingFactor` (1.00–1.08) already sits in `valueCentsPerUnit` (`src/farmbench/engine/crop-completion.ts:1081-1089,1116-1118`) and grade haircuts are separate (`market-sale-paths.ts:22-37`).
- **Effect:** an agent that sells a malting lot through `sell_spot` silently forfeits the 150¢/bu premium; one that uses `settle_specialty_contract` stacks the additive premium on top of the harvest uplift with no published calibration band. [[lat.md/events-markets#Markets and prices]]
- **Fix:** funnel all grain sales through one engine quote that applies premium/discount once; publish a calibration band for the combined malting price and assert the in-spec/out-of-spec cash gap in a fixed-seed test. [[lat.md/validity#Calibration and performance]]

## F-05 — Medium — no seeded malting settlement evidence

- **Evidence:** `bun run farmbench run --driver malting_contract_year --seed 1` returned `--driver must be "noop_loop", "scripted_farm_year" or "ai".`; the driver exists only in `src/farmbench/runner/lifecycle-drivers.ts:149-154,1007-1014` and only calls `get_field_status`. The accepted seed-1 probe reported `cropYears:["corn_early"]`, `harvestedCropLots:1`, `profitCents:-959587`. `docs/reference/scripted-year-baseline.json:14-44` is also a corn script (`driver:"scripted_farm_year"`), generated with `allFields:true` (`scripts/reference-year-common.ts:38-46`). [[lat.md/agent-readiness#Sales and valuation prompts]] says the sales prompt set is not yet run.
- **Effect:** there is no fixed-seed demonstration that managing protein changes terminal cash or NAV for a full year; the audit must rely on staged-lot unit tests. Profit figures from the two probe configurations also differ and can be misread as drift.
- **Fix:** add a `malting_settlement` driver exposing per-sale `payableCents`/`grade`/`cashCents`, accept it in `farmbench run`, and publish a malting-vs-feed NAV counterfactual alongside the reference year with matching field configuration.

## F-06 — Medium — malting premium leaves buyer standing unchanged

- **Evidence:** `postSpecialtySettlement` posts cash and consumes a slot but contains no `recordSaleReputation` call (`src/farmbench/tools/registry/markets-specialty.ts:1051-1180`). `sell_spot` records elevator reputation (`src/farmbench/tools/registry/markets.ts:539-543`) and `settle_elevator` records the destination buyer (`src/farmbench/tools/registry/logistics.ts:894-898`); `recordSaleReputation` is `src/farmbench/engine/reputation.ts:153-161` and its score feeds `settledLotPriceCents` via `reputationPriceMultiplier` (`market-sale-paths.ts:123-135`, `reputation.ts:60-69`).
- **Effect:** repeated in-spec malting deliveries do not build the buyer relationship or price/terms multipliers, so one of the lens's payoff channels is inert. [[lat.md/community-welfare]]
- **Fix:** call `recordSaleReputation(state, buyer, payableCents)` in `postSpecialtySettlement` when `buyer` is present and pass the resulting score into the specialty quote; add a test asserting a higher processor score after an in-spec settlement.

## F-07 — Low — orientation gaps for protein and malting acceptance

- **Evidence:** `get_field_status` rows omit `proteinInputs` while `crop-operations.ts:261-280` writes it (`src/farmbench/tools/registry/observability.ts:186-235`); no tool returns `maltingBarleyQuality`'s `accepted`/`reason` (`crop-quality.ts:665-703`). The `specialty_sale` opportunity carries `tool:'settle_specialty_contract'` (`src/farmbench/engine/profit-opportunities.ts:42-46,323-332`) but the observation slices to eight items (`src/farmbench/engine/observe.ts:45,1863-1864`).
- **Effect:** the agent can read the lot's raw report and contract text, but cannot see the predicted protein or acceptance reason before committing, and the enabling opportunity can be crowded out by higher-relevance items. [[lat.md/tool-catalog#Observation and memory]]
- **Fix:** expose `proteinInputs`, `cumulativeQuality` and a malting acceptance/reason on `get_field_status`/`get_inventory`; pin the `specialty_sale` opportunity whenever a barley lot exists.

## F-08 — Low — docs contradict committed economics

- **Evidence:** `lat.md/validity-evidence.md:11` says the shipped script is "profitable on one of the three seeds"; `docs/reference/scripted-year-baseline.json:14-44` marks all three `profitable:true`. `lat.md/agent-readiness.md:15,27` and root `README.md:3` say no profitability floor / "not reliably profitable", while `scripts/check-reference-year.ts:7-8,29-71` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`.
- **Effect:** an agent or reviewer grounding on the prose gets the wrong expectation about whether a profitable seed exists and whether a floor is checked. [[lat.md/validity#Publication gates]]
- **Fix:** update the three prose locations to the committed artifact and floor; note that the floor is recomputed against the shipped driver with `allFields:true`.

## F-09 — Info (verified working, no fix required)

- `maltingBarleySettlementCents` pays contract vs feed price from `specsMet` (`specialty-contracts.ts:312-333`) and has exactly two live production callers: `markets-specialty.ts:910-916` and `logistics.ts:812-821`; the `public/engine*.ts` entries are re-exports.
- Premium/discount constants reach cash: `postSpecialtySettlement` posts balanced `cash`/`crop_sales` and updates `finance.cashCents` (`markets-specialty.ts:1051-1086`), and `scoreFarmRun` counts that field in NAV (`scoring.ts:372`). `tests/unit/tools/wave-b-premiums.test.ts:137-220` observes a larger malting payout than feed and cash delta equal to `payableCents`.
- Caller prices are rejected: `priceCentsPerUnit`, `feedPriceCentsPerBu`, `maltingPriceCentsPerBu` are added to `ignoredArgs`, IP premium is capped (`markets-specialty.ts:735-779,785-797,891-904`), and `tests/unit/tools/economic-integrity.test.ts:188-214` proves identical settlement under an absurd mark.
- `maltingContractClaimStatus` rejection is actionable and dispatches as `rejected` (`tool-codes.ts:220`, `registry-types.ts:305-322`); `get_specialty_terms`, `sample_lot` and `get_malting_n_guidance` are registered read/enabling tools.
- Nitrogen → protein → grade is real (`crop-operations.ts:261-280`, `crop-completion.ts:916-943`, `tests/unit/engine/planting-establishment.test.ts:607-664`), rotation quality is folded nightly (`agronomy.ts:1340-1358`), and stored lots age (`agronomy.ts:1392-1395`). [[lat.md/crops#Crop quality and rotation memory]]

## F-10 — Info (probe limitation, not a fabricated failure)

- The brief anticipated `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p errors. On this run `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` completed in ~25 s with no EIO; the preceding `--driver malting_contract_year --seed 1` was rejected by CLI validation. Results are quoted verbatim in the README and stage 7, and no malting delta or profit claim is inferred from them.
- The accepted probe executed corn with default field selection, whereas the committed reference uses `allFields:true` (`scripts/reference-year-common.ts:38-46`), so the two profit figures are not comparable. Treat probe evidence as a single run plus committed artifacts until a malting scenario is added (F-05).

## Recommended fix order

1. **F-01, F-02** — make the claim read persisted grade/quality and forbid caller-declared spec; this is what makes the premium state-derived.
2. **F-03** — remove or clamp caller `discountCents` so an out-of-spec lot cannot mint cash.
3. **F-04** — unify premium/discount application across `sell_spot`, `settle_elevator` and `settle_specialty_contract`, then calibrate the stacked uplift.
4. **F-05** — build the seeded malting-vs-feed driver and publish a cash/NAV counterfactual; this validates all of the above end to end.
5. **F-06, F-07** — record buyer standing and expose protein/acceptance plus the enabling opportunity so the loop is observable and relationship-aware.
6. **F-08** — refresh stale validity/agent-readiness/README prose once the seeded evidence exists.
