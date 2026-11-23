# Findings and fixes — test-weight-protein farmer

Severity-ranked findings from a source-verified audit of the quality-to-price operational loop under the narrow test-weight/protein lens. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher sale routes, work-order settlement, cash/receivable/NAV/standing posts and simulation systems were checked. No live model provider was invoked. The fixed-seed quality-year probe could not produce a score (F-07/F-10); profit evidence rests on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | A barley lot with no state-derived spec can mint the +150¢/bu malting premium from caller-supplied protein/moisture/germination and `passedSpec`. | 5, 7 |
| F-02 | Medium-High | Standard-path test weight is a synthetic quality proxy, never stored on the lot; `harvestGrade` ignores protein. | 2, 4 |
| F-03 | Medium-High | Realized protein and test weight are stored on `harvestReport` but exposed by no public tool; no quality-price schedule view. | 1, 3, 8 |
| F-04 | Medium | `settledValueFactor` / `qualityIndex` / `valueCentsPerUnit` settlement branches are dead — those fields do not exist on inventory lots. | 6 |
| F-05 | Medium | Grade/protein never enter buyer standing; `sell_spot` awards a flat revenue-threshold gain and only delivery misses debit it. | 6, 8 |
| F-06 | Medium | Accepted malting `valueFactor` saturates at 1.08 for every in-band protein; no within-band gradient or calibration band. | 2, 7 |
| F-07 | **High** | `--seed 1 scripted_farm_year` crashes (`Canonical JSON does not allow values of type undefined`), so the quality year cannot be reproduced. | 7, 8 |
| F-08 | Low | Doc drift: `validity-evidence.md` contradicts the profitable artifact; prompt cites the wrong file for `barleyProteinPctFromNitrogen`; yield/quality split undocumented. | 2, 8 |
| F-09 | Info (works) | Nitrogen→protein→malting band→lot grade→cash/NAV chain is live; caller prices are rejected; clock and settlement post real state. | all |
| F-10 | Info | Fixed-seed quality-year probe unavailable; artifact used instead (brief predicted EIO; observed failure was a canonicalization crash). | 7, 8 |

---

## F-01 — High — caller can self-certify the malting premium

- **Evidence:** `settle_specialty_contract` falls back to `input['proteinPct']`, `input['moisturePct']` and `input['germinationPct']` whenever the lot lacks `harvestReport.proteinPct` (`src/farmbench/tools/registry/markets-specialty.ts:843-861`), and `passedSpec = input['passedSpec'] === true` when `usesPersistedGates` is false (`:703-712`). `maltingContractClaimStatus` accepts any in-band caller numbers (`src/farmbench/engine/specialty-contracts.ts:270-308`), and `maltingBarleySettlementCents` then pays `quantity × (price + MALTING_PREMIUM_CENTS_PER_BU)` (`markets-specialty.ts:905-916`; `market-sale-paths.ts:195`). A barley lot harvested with no N program has no `harvestReport.proteinPct` and grade `feed` (`crop-completion.ts:935-939`). [[lat.md/marketing-channels#Specialty contracts]]
- **Effect:** the published claim "a claim without spec is rejected instead of paid as malting" (`markets-specialty.ts:822-823`) is false for un-specced lots; an agent can buy cheap feed barley and assert the 9–12.5% band to capture +150¢/bu, breaking caller-price/spec authority.
- **Fix:** return `MALTING_SPEC_REQUIRED` whenever `harvestReport.proteinPct`, `lot.moisturePct` or `report.germinationPct` (or `lot.seedLot.germinationPct`) is missing instead of reading `input[...]`; require `usesPersistedGates` before honouring `passedSpec`; add a fixed-seed regression test that a no-N barley lot cannot settle as malting.

## F-02 — Medium-High — synthetic test weight; `harvestGrade` ignores protein

- **Evidence:** `harvestGrade` takes only `(moisturePct, testWeightLbPerBu, maxMoisturePct, minTestWeight)` and grades moisture/test weight only (`src/farmbench/engine/harvest.ts#harvestGrade:80-98`); the apparent four-argument test calls pass thresholds, not protein (`tests/unit/engine/harvest.test.ts:20-23`). Standard harvest calls it with `54 + 6·clamp(stand.cumulativeQuality)` (`crop-completion.ts:1098-1101`) and never passes `testWeight` into `harvestToInventory` (`:1077-1104`), so the lot's `testWeight` becomes `null` (`harvest.ts:353,371`). Only the zoned path stores a (also default-synthetic) test weight (`crop-zones.ts:830-868`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- **Effect:** the `light test weight` branch cannot fire under `standard`, and no measured test weight reaches settlement; protein reaches grade only through the separate `maltingBarleyQuality` branch (stage 5).
- **Fix:** implement one shared per-crop test-weight curve for both rulesets, pass it as `testWeight` in `crop-completion.ts:1077-1104`, and either extend `harvestGrade` with an optional protein argument or document the two-helper split in `lat.md/crops`.

## F-03 — Medium-High — realized protein/test weight not observable

- **Evidence:** `FieldObservation` has no protein/test-weight/grade fields (`src/farmbench/engine/observe.ts:173-190`, builder `:667-706`); `lotNavLines` exposes `grade`, `moisturePct`, `valueCents` but not `proteinPct` or `testWeight` (`src/farmbench/engine/zone-observability.ts:250-288`); no tool reads `harvestReport.proteinPct` (settlement only, `markets-specialty.ts:843-861`). `GRADE_DISCOUNTS`/premium constants are never published (`market-sale-paths.ts:22-37,195-196`). [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the agent cannot "read test weight and protein at harvest" or see the grade→price schedule before selling; it sees only the resulting `malting`/`feed` label in `get_nav`.
- **Fix:** add `proteinPct`/`testWeightLbPerBu` to `FieldObservation`, `lotNavLines` and `get_nav`; publish a `get_quality_schedule` read tool exposing the grade haircuts and malting premium with `enablingTool` links.

## F-04 — Medium — dead settled-value pricing branches

- **Evidence:** `settledLotPriceCents` accepts `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex` and resolves price from them (`src/farmbench/engine/market-sale-paths.ts:72-85,139-151`), and all three production callers pass them through unsafe casts (`tools/registry/markets.ts:445-467`, `market-channels.ts:523`, `logistics.ts:728`). But `InventoryLotState` defines none of those fields (`src/farmbench/engine/state/storage-state.ts:27-48`) and `harvestToInventory` returns only `valueCents` (`harvest.ts:365-377`).
- **Effect:** quality-to-cash actually flows through `valueCents / quantity` (`market-sale-paths.ts:145-146`); the documented "settled value factor / quality index reach cash" claim in `lat.md/enterprise-economics#Chains and sale paths` is misleading, and the branches are unreachable dead code. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Fix:** persist the three fields on the lot at harvest or delete the branches and correct the doc; add a unit test asserting the resolved price source for a graded grain lot.

## F-05 — Medium — grade/protein do not move buyer standing

- **Evidence:** `sell_spot` calls `recordSaleReputation(result.state, 'elevator', result.revenueCents)` on every sale (`src/farmbench/tools/registry/markets.ts:539`), but `recordSaleReputation` awards a flat +1 or +2 based only on whether `revenueCents >= 50_000` (`src/farmbench/engine/reputation.ts#recordSaleReputation:154-161`); grade/protein are not inputs. Standing is additionally debited only inside `if (missedWindow)` via `deliveryWindowStandingDelta(daysLate)` (`markets.ts:616-651`), and reputation affects price one-way through `reputationPriceMultiplier` (`market-sale-paths.ts:123-135`). [[lat.md/marketing-channels#Direct channels]]
- **Effect:** the persona's buyer-standing success condition is not driven by the protein/test-weight band; better grain can only raise standing indirectly if the larger sale happens to cross the 50,000¢ revenue threshold.
- **Fix:** add a bounded `deliveryQualityStandingDelta(grade)` applied on every graded sale and persist it through `counterpartyStanding` (`markets.ts:646-649`), with a regression test that a malting delivery raises and a feed delivery lowers standing.

## F-06 — Medium — no within-band protein gradient or calibration

- **Evidence:** `maltingBarleyQuality` computes `1 + (11 − |protein − 11|)·0.01` but clamps to 0.95–1.08 (`crop-quality.ts:698-700`), so all accepted proteins 9–12.5% pay the same 1.08; the +150¢ contract premium is a flat constant (`market-sale-paths.ts:195`). The helper calls its own surface "provisional" (`crop-nutrients.ts:100-104`) and no calibration band covers it ([[lat.md/validity#Calibration and performance]]).
- **Effect:** a "high-protein vs low-protein" A/B inside the band shows no price difference; only in-band vs feed does.
- **Fix:** remove the saturation so value varies smoothly with protein, and publish the premium under a `CALIBRATION_BANDS` entry once external data exists rather than inventing constants.

## F-07 — High — seed-1 quality-year driver crashes

- **Evidence:** two runs of `bun run farmbench run --driver scripted_farm_year --seed 1` (and `bun src/farmbench/cli.ts …`) printed the `run started` log then `Canonical JSON does not allow values of type undefined` and exited 1 with no score/finalHash; the no-op `bun run farmbench run --seed 1` succeeded (1460 steps, `navCents` 20052656, exit 0). `README.md:5,44` documents the scripted driver as the deterministic 365-day quality vehicle.
- **Effect:** no fresh fixed-seed quality season can be run, so stage-7 band discrimination and stage-8 settlement cannot be observed at runtime; artifact evidence cannot be independently reproduced in this checkout.
- **Fix:** locate the `undefined` field written into `FarmState` before canonical hashing (the driver's crop/haul/sale path) and normalize/omit it; add a regression that the scripted driver completes on seeds 1–3 and reproduces `docs/reference/scripted-year-baseline.json`.

## F-08 — Low — documentation drift and mis-citation

- **Evidence:** `lat.md/validity-evidence.md:11` says the regenerated reference is unprofitable on all three seeds, but `docs/reference/scripted-year-baseline.json:16-44` records all three `profitable:true` (seed 1 +435,967¢). The prompt's section-4 citation `crop-completion.ts#barleyProteinPctFromNitrogen` is wrong: the definition is `crop-nutrients.ts:105-123`, imported at `crop-completion.ts:17`. `yield.ts#yieldPotential:12-20` has no protein term by design but the split is not stated in `lat.md/crops`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** an agent or auditor reading docs/prompt gets a stale economics narrative and a wrong file pointer, and may misread the yield/quality split as a defect.
- **Fix:** reconcile `lat.md/validity-evidence.md` with the artifact, fix the symbol link in the sales prompt/reference, and add one sentence to `lat.md/crops` stating that quality reaches price via `settledValueFactor`, not `yieldPotential`.

## F-09 — Info (works) — verified working quality chain

- **Evidence:** `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:105-123`) is called on N application to barley (`crop-operations.ts:263-280`) and at harvest (`crop-completion.ts:917`); `maltingBarleyQuality` (`crop-quality.ts:665-703`) is called live at `crop-completion.ts:927`; its factor reaches `settledValueFactor` and lot book value (`:1071,1102-1104`); `sell_spot` rejects caller prices (`tools/registry/markets.ts:185-194`), derives the engine quote (`:200-210`) and settles via `settledLotPriceCents`/`sellSpotLot` (`:440-473`); `settle_specialty_contract` pays +150¢/bu and posts cash (`markets-specialty.ts:905-916,1051-1086`); NAV includes inventory value (`scoring.ts:477-482,518-520`); clock is 1460 ticks (`clock.ts:20`, `calendar.ts:8`), confirmed by the no-op probe. [[lat.md/events-markets#Markets and prices]] [[lat.md/simulation#Phase clock]]
- **Effect:** the core persona bet — nitrogen-derived protein changes the grade and the cash/NAV paid — is real and reachable through public tools, provided a real N work order binds and completes.
- **Fix:** none required; preserve with regression tests when addressing F-01/F-02/F-07.

## F-10 — Info — runtime probe limitation

- **Evidence:** the brief predicted `bun` EIO on `src/farmbench/core/rng.ts` and intermittent 9p `Input/output error`. In this session no EIO occurred, but the only quality-year probe crashed on canonicalization (F-07) while the no-op probe succeeded; no live provider was invoked. Findings therefore rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`.
- **Effect:** no fabricated probe result is presented; the stage-7 A/B and stage-8 cash delta are inferred from code and the committed artifact, not observed at runtime.
- **Fix:** once F-07 is fixed, rerun `--seed 1` scripted and dispatcher probes and replace the artifact-only claims with observed numbers (and record any EIO if it recurs).

## Recommended fix order

1. **F-07** — fix the seed-1 scripted-driver canonicalization crash so the quality year runs and evidence can be reproduced.
2. **F-01** — close the caller self-certification seam before any malting premium can be minted on an un-specced lot.
3. **F-02, F-03** — make test weight a real, persisted measurement and expose realized protein/test weight plus the grade-price schedule to the agent.
4. **F-04, F-05** — align settlement fields with real lots and make quality move buyer standing.
5. **F-06, F-08** — add a within-band gradient/calibration and reconcile stale docs and citations.
6. **F-09, F-10** — preserve the verified chain with regression tests and rerun fixed-seed probes once the driver is restored.
