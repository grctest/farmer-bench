# Findings and fixes — grain-grade-haircut farmer

Severity-ranked findings from a source-verified audit of the grade-discount grain sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher probe **did run successfully** with `/workspace/.tools/bun` (no EIO in this environment): seed-1 `get_market_prices`/`get_observation` returned `OK`, the observation carried zero grade/bid/discount fields, and `sell_spot` rejected a caller `priceCents` with `INVALID_SALE`. No live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Grade haircut IS live: `settledLotPriceCents` → `qualityAdjustedPriceCents` → `GRADE_DISCOUNTS` reaches cash/receivables; suspected dead seam disproven. | 3, 5, 8 |
| F-02 | **High** | `buildObservation` exposes no lot grade, buyer bid or discount schedule; no tool publishes `GRADE_DISCOUNTS`. | 1, 2, 8 |
| F-03 | Medium-High | `buildSettlementTicket` is display-only and receives `gradeDiscountCents: 0`; its `netCents` never posts to cash. | 5, 7 |
| F-04 | Medium | `gradeDiscountFromPriceCents` is advisory-only and computes its figure on an already-discounted price. | 3, 5, 6, 8 |
| F-05 | Medium | Two different functions are exported as `gradeDiscountCents`; the public barrel exports the one not used by live settlement. | 3, 6 |
| F-06 | Medium | `GRADE_MULTIPLIERS` disagrees with `GRADE_DISCOUNTS` for `sample` (0.6 vs 0.85) and `feed` (0.85 vs 0.88). | 2, 3, 6, 7 |
| F-07 | Medium | `selectElevatorBuyer` and elevator `gradeDiscountTableCents` have no production callers. | 1, 6 |
| F-08 | Medium | `get_market_offers` shows raw market price, not the reputation-adjusted quote `sell_spot` settles at. | 1, 4, 8 |
| F-09 | Info (works) | Caller-supplied prices rejected by `sell_spot` (`INVALID_SALE`, probe-confirmed) and ignored by `settle_elevator`. | 4, 5 |
| F-10 | Info (works) | Harvest grade, stored aging and `dry_batch` regrade are real state mutations readable via `get_inventory`. | 2, 7 |
| F-11 | Medium-High | No profitable fixed seed and no grade-aware driver/scenario or grade-to-cash evidence. | 8 |
| F-12 | Info (works) | Fixed-seed `--seed 1` dispatcher probe actually ran; brief's predicted EIO did not occur. | all |

---

## F-01 — Info (verified working) — the grade haircut is live in the settled price

- **Evidence:** `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) → `gradeDiscountRate` (`:43-45`) → `qualityAdjustedPriceCents` (`:61-69`) → `settledLotPriceCents` (`:109-192`) which calls it at `:119` and uses `gradeAdjustedMarketPriceCents` as floor/cap at `:152-184`. Live callers: `src/farmbench/tools/registry/markets.ts:440` (`sell_spot`), `logistics.ts:726` (`settle_elevator`), `market-channels.ts:523`, `markets-specialty.ts:744`; forward delivery `marketing-contracts.ts:784`. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** a graded lot actually settles at a haircut-adjusted price; `sellSpotLot` (`src/farmbench/engine/markets.ts:419-501`) posts the proceeds to cash (or `receivables` for `deferred_pay`, `marketing-contracts.ts:798-809`) and reduces lot book value. The prompt's suspected seam — that `settledLotPriceCents` ignores the discount — is disproven.
- **Fix:** none required; protect with a counterfactual test (F-11).

## F-02 — High — orientation is grade-blind

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667`) and its interfaces (`:180-190,435-540`) have no grade/lot/bid/discount field; `visibleProfitOpportunities` (`observe.ts:1120,1215-1216`) has no generic `sell_spot` row (`src/farmbench/engine/profit-opportunities.ts:20-304`). `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) is internal only — absent from `src/farmbench/public/engine-markets.ts:30-42` and tools. Seed-1 probe: `get_observation` data serialized with 0 grade/bid/discount matches; [[lat.md/tool-catalog#Observation and memory]].
- **Effect:** the agent must know to call `get_inventory` (`observe.ts:333-355`), `get_market_prices` (`:743-752`) and `get_market_offers` (`:1321-1370`) separately; without them it cannot see the attribute that drives its entire edge or the applicable haircut.
- **Fix:** add a `saleContext` slice to `buildObservation` (graded lots with `grade`, `gradeDiscountRate`, `valueCentsPerUnit`, engine quote, adjusted price), publish `GRADE_DISCOUNTS` via a `get_grade_schedule` tool, and add a `sell_spot` opportunity carrying the lot id and enabling arguments.

## F-03 — Medium-High — settlement ticket is display-only and zeroes the grade line

- **Evidence:** the only production call to `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:716-759`) passes `gradeDiscountCents: 0` at `src/farmbench/tools/registry/logistics.ts:917-928`; `netCents`/`lines` are returned only in `data` (`:1003-1004`), never posted. Cash comes from `sellSpotLot` (`:856-867`) and the extra-dockage ledger entry (`:868-891`); `sell_spot` returns no ticket (`markets.ts:654-668`). [[lat.md/marketing-channels#Elevator and freight]]
- **Effect:** an agent that reconciles `ticketLines` to cash sees no grade deduction and can wrongly conclude the haircut is cosmetic; the artifact cannot falsify a settlement bug.
- **Fix:** pass the raw quote and the real grade haircut into the ticket, assert `ticket.netCents === actualCashDelta`, post from the ticket (or keep price authoritative but reconcile), and return the same ticket from `sell_spot`.

## F-04 — Medium — competing grade helper is advisory-only and understates the haircut

- **Evidence:** `gradeDiscountFromPriceCents` (`market-sale-paths.ts:48-54`) has one production caller, `logistics.ts:848-852`; its result is only `data.gradeDiscountCents` (`:976`) and is excluded from the cash `adjustment` (`:868`). It is evaluated on `price` which was already adjusted by `settledLotPriceCents` at `:762`. `[[lat.md/marketing-channels#Elevator and freight]]` describes it as "the live grade discount".
- **Effect:** the advertised discount figure understates the applied haircut (US No. 2: 19c reported vs 20c applied on a 1000c quote) and never touches cash; two agents comparing quoted vs realized discounts get inconsistent numbers.
- **Fix:** feed it the raw engine quote, use the same `gradeDiscountRate` projection as `qualityAdjustedPriceCents`, and label the output as informational or remove the caller.

## F-05 — Medium — `gradeDiscountCents` names two different functions

- **Evidence:** `market-sale-paths.ts:57` aliases `gradeDiscountFromPriceCents`; `elevator.ts:267` aliases `gradeDiscountTableCents` (`:259-264`). Public barrels export the elevator one (`src/farmbench/public/engine-markets.ts:39`, `src/farmbench/public/engine.ts:536`) and `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:14,80` test it, while live settlement uses the market-sale-paths rate.
- **Effect:** a developer/agent importing the public symbol gets a table lookup that is not used by `sell_spot` or `settle_elevator`, inviting a wrong price model.
- **Fix:** rename to `gradeRateDiscountCents` / `elevatorTableDiscountCents`, export only the live one, and add a type-level acceptance assertion tying the public export to `settledLotPriceCents`.

## F-06 — Medium — two disagreeing grade tables

- **Evidence:** `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) gives `sample = 0.15`, `feed = 0.12`; `GRADE_MULTIPLIERS` (`:200-214`) gives `sample = 0.6`, `feed = 0.85`. `gradeMultiplier` (`:217-221`) is live in `src/farmbench/tools/livestock/registry-apiary-harvest.ts:178-180` and `registry-livestock-sales.ts:122,235`.
- **Effect:** the same grade label means an 15% haircut for a grain lot but a 40% haircut for honey/lamb products, so cross-enterprise grade comparisons are wrong; [[lat.md/crops#Crop quality and rotation memory]] describes one grade vocabulary.
- **Fix:** derive `GRADE_MULTIPLIERS` from `1 − gradeDiscountRate` (or delete it) and add an invariant test across every grade key.

## F-07 — Medium — documented elevator helpers with no production callers

- **Evidence:** `gradeDiscountTableCents` (`elevator.ts:259-264`) is referenced only by its own alias (`:267`); `selectElevatorBuyer` (`:514`) is referenced only by `public/engine-markets.ts:40`, `public/engine.ts:813` and `tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`. `elevatorBuyerAlternatives` (`:435`) *is* live via `logistics.ts:161`. [[lat.md/marketing-channels#Elevator and freight]]
- **Effect:** the public surface advertises a buyer-selection and a grade-table helper that cannot influence any sale; agents may plan around a buyer choice the engine never makes.
- **Fix:** call `selectElevatorBuyer` from `rankHaulDestinations` (`logistics.ts:161`) and retire `gradeDiscountTableCents`, or remove both exports.

## F-08 — Medium — displayed bid differs from settlement quote

- **Evidence:** `get_market_offers` uses `marketPrice(market, marketCrop(crop.id))` (`src/farmbench/tools/registry/observe.ts:1339-1340`); `sell_spot` uses `counterpartySalePriceCents` (`markets.ts:201-205`) which applies `reputationPriceMultiplier(getReputationScore(...))` (`src/farmbench/engine/market-system.ts:819-833`). Buyer standing is real state (`recordSaleReputation`, `reputation.ts:154`; `markets.ts:539-543`).
- **Effect:** an agent's expected revenue from public reads is systematically wrong whenever buyer standing ≠ 50, undercutting the "check settled cash, not a displayed label" persona.
- **Fix:** make `get_market_offers` call `counterpartySalePriceCents` and publish the standing score/basis used, with a dry-run that previews the exact `settledLotPriceCents` output.

## F-09 — Info (verified working) — caller prices are rejected

- **Evidence:** `sell_spot` rejects `input.priceCents` with `INVALID_SALE` ("spot price is engine-controlled") at `markets.ts:185-194`; probe confirmed the exact envelope in the evening phase. `settle_elevator` derives `marketPriceCents` from state (`logistics.ts:623-630`) and lists caller `priceCentsPerBu` in `ignoredArgs` (`:969`); `markets-specialty.ts:735,777-778` likewise. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** an agent cannot mint cash by supplying its own mark; engine quotes are authoritative on spot, elevator and specialty paths.
- **Fix:** none required; keep a regression test that a hostile caller price leaves `cashCents` unchanged.

## F-10 — Info (verified working) — grade formation and regrade are real

- **Evidence:** `harvestGrade` (`harvest.ts:80`) is applied at `crop-completion.ts:1090-1104` with `valueCentsPerUnit`; stored aging `advanceStoredCropQuality` (`crop-quality.ts:410`) runs nightly (`agronomy.ts:1410`); `grainGradeAfterDrying` (`crop-quality.ts:798-807`) is live via `drying.ts:247,656` and `storage.ts:478,608`, mapping high-moisture 12% → US No. 2 2% / US No. 3 5% (`market-sale-paths.ts:22-37`). `get_inventory` (`observe.ts:333-355`) reads grades back.
- **Effect:** grade is a genuine state variable and regrading can raise realized price through the live `settledLotPriceCents` floor.
- **Fix:** none required; expose the economics via a tool (F-02) and a counterfactual test (F-11).

## F-11 — Medium-High — no profitable seed and no grade-isolating evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` on all seeds, one harvested lot; `scripts/check-reference-year.ts` rechecks NAV/profit/lots but enforces no profitability floor ([[lat.md/validity-evidence#Baselines]]). `src/farmbench/runner/scripted.ts:565-603` dries to pass the moisture gate and sells, never choosing grade; no scenario isolates grade ([[lat.md/runner-scripts#Lifecycle drivers]]).
- **Effect:** even a perfect grade-aware agent cannot demonstrate a profit edge, and the committed artifact contains no grade/rate/ticket/standing deltas to prove grade-to-cash transmission.
- **Fix:** add a `grain_grade_haircut` driver comparing two grades on seed 1, extend the artifact with grade/rate/ticket/standing/cash fields, rebalance fixed costs/yield and enforce a published floor. [[lat.md/validity#Calibration and performance]]

## F-12 — Info (verified working) — fixed-seed probe actually ran

- **Evidence:** `/workspace/.tools/bun -e` with `createRun({seed:'1'})` (from `src/farmbench/engine/facade.ts`) → `createSession` + `invokeTool` (`src/farmbench/runner/dispatcher.ts:803,360`) produced `OK` for `get_market_prices` and `get_observation`, `evening` phase after two `end_phase` calls, `INVALID_SALE` for a caller price, and `INVALID_SALE` "no inventory lot for corn" without a lot. The brief's expected `EIO reading .../rng.ts` did not occur with this binary; `bun` was not on `PATH`, so the absolute binary path was used.
- **Effect:** reachability and caller-price rejection are runtime-confirmed rather than source-only; the grade/quote mismatches above remain source-verified plus observation/probe evidence.
- **Fix:** none required; note that runtime reproducibility depends on the chosen bun binary and the flaky mount, so the committed artifact remains the durable evidence.

## Recommended fix order

1. **F-02** — put graded lots, the engine quote and the applied rate into `buildObservation` and publish the discount schedule; without perception the agent cannot run the loop.
2. **F-08** — make the displayed bid equal the `sell_spot` quote so expectations match settlement.
3. **F-03, F-04** — make the settlement ticket and the reported grade discount reconcile to cash, eliminating the misleading advisory figures.
4. **F-05, F-06** — unify the grade tables and the `gradeDiscountCents` exports so there is one authoritative rate.
5. **F-07** — wire or retire the dead elevator helpers so the public surface stops advertising no-ops.
6. **F-11** — add a grade-haircut counterfactual driver/artifact and address fixed-cost/yield calibration and the profitability floor; verify a grade-aware agent beats a naive planter on seed 1.
