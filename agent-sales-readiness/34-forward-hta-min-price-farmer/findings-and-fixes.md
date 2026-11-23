# Findings and fixes — forward HTA min-price farmer

Severity-ranked findings from a source-verified audit of the four-variant forward-contract loop. Every section-4 symbol and every helper named in the docs was opened in source and its callers traced across `src/` and `tests/`, including dispatcher registration, the live tick system, ledger postings, receivables, NAV inputs, buyer standing and simulation order. One fixed-seed dispatcher probe was attempted and its real output is recorded below. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-12 | **Critical** | Caller-supplied `floor`/`basis` are unbounded and become the settlement price, so a min-price floor or basis spread can mint cash. | 2, 4, 6 |
| F-01 | **Info (works)** | Four variants sign, price and settle real cash/receivables; caller prices rejected; moisture gates, grades and shortfall post balanced ledger entries. | 2, 4–7 |
| F-02 | **High** | Scale shrink is counted as shortfall, so a conforming wet delivery can be defaulted, debited and blacklisted. | 5–7 |
| F-03 | **High** | Calibrated roll/cancel fees are bypassed: tools pass caller-supplied fees defaulting to `0`. | 3 |
| F-04 | Medium-High | `MIN_PRICE_FEE_BPS` is dead; the actual floor fee uses `calibrated-finance.ts` constants the docs do not name. | 3 |
| F-05 | Medium-High | The shortfall "buyback" is a cash debit with a "no lock mechanism — ledger memo only" memo, not a payable or repurchase. | 7 |
| F-06 | Medium | Fee bands, variant quotes, grade haircuts and grain-buyer standing are absent from observation; contract opportunity is low-relevance. | 1 |
| F-07 | Medium | No settlement receipt tool or enabling tool; per-variant cash/shrink/receivable fields only readable from raw market state. | 6, 8 |
| F-08 | Medium-High | No contract-specific fixed-seed driver or committed artifact: the reference year never signs a contract, so no season-level NAV evidence exists. | 8 |
| F-09 | Info (probe limitation) | The single `--seed 1` probe ran as `noop_loop` (1460 steps, NAV 20,052,656¢); the anticipated `EIO` did not occur, but no contract tool was exercised. | 8 |
| F-10 | Info | `[[lat.md/validity-evidence#Baselines]]` text contradicts the committed baseline JSON (all three seeds profitable); neither covers contracts. | 8 |
| F-11 | Info (works) | `priceHtaContract` is not advisory: its `htaPriced`/price mutation is read by settlement, disproving the suspected dead seam. | 4 |

---

## F-12 — Critical — unbounded caller `floor`/`basis` becomes the settlement price

- **Evidence:** `sign_marketing_contract` rejects `price`/`priceCents` (`src/farmbench/tools/registry/markets.ts:861-878`) but forwards caller `floor`/`floorPriceCentsPerUnit` (`:880,917-919`) and `basis`/`basisCentsPerUnit` (`:879,914-916`) with only `Math.trunc`. `signForwardContract` uses the supplied floor directly as `priceCentsPerUnit` (`src/farmbench/engine/marketing-contracts.ts:311-312`) and validates only "positive safe integer, positive notional" (`:323-334`) — no cap relative to the market quote. At settlement, `effectiveBasePrice` is `max(contract.priceCentsPerUnit, deliverySpot)` for `min_price` (`:681-682`) or `deliverySpot + basisCentsPerUnit` for `basis` (`:679-680`), then `qualityAdjustedPriceCents` and `sellSpotLot` post that price to cash (`:784-799`; `assertSaleAmounts` at `src/farmbench/engine/markets.ts:505-512` checks only positivity/safe-integer).
- **Effect:** an agent can sign a min-price contract with an arbitrarily large floor (or a huge basis spread) and have settlement debit `cash` at that price, minting value. The "prices are engine-set" guarantee covers `price`, not the two inputs that actually determine the paid price for these variants. This is the caller-seeded-price class of exploit that other domains have closed ([[lat.md/agent-readiness]]).
- **Fix:** bound `floorPriceCentsPerUnit` and `basisCentsPerUnit` to an engine-derived band around `forwardOfferPriceCents(spot)` (e.g. ± a published percentage in `CONTRACT_FEE_BANDS`), clamp or reject out-of-band values in `signForwardContract` itself, and add a regression probe that a caller floor far above spot is rejected while a modest floor settles at `max(floor, spot)`.

## F-01 — Info (works) — verified four-variant settlement mechanics

- **Evidence:** `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:169-421`) persists all five variants with `pricingVariant` (`:375-382`); the live caller `createMarketSystem` → `settleDueForwardContracts` (`src/farmbench/engine/market-system.ts:184`, `tick.ts:18-35`) prices from `contractPricingType` (`markets.ts:61-65`) and calls `sellSpotLot` (`marketing-contracts.ts:788-799`, `markets.ts:376-463`), which decrements inventory and posts balanced ledger entries. Caller prices are rejected at `src/farmbench/tools/registry/markets.ts:861-878`. Moisture gates (`:720-737`), grade haircuts (`:784-787`, `market-sale-paths.ts:22-37`) and shortfall cash posting (`:834-860`) are real. [[lat.md/finance#Ledger]] [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** the loop is not cosmetic: locked/spread/floor differences, grade, moisture and shortfall all reach cash, receivables and buyer standing.
- **Fix:** none required; preserve these paths and add the regression drivers in F-08 so the behaviour is locked by evidence.

## F-02 — High — scale shrink is misbooked as shortfall default

- **Evidence:** in `settleDueForwardContracts`, `deliveredQuantity += sale.paidQuantity` (`marketing-contracts.ts:801`) while `grossDeliveredQuantity += quantity` (`:802`); `remaining = contract.quantity - deliveredQuantity` (`:805`) and `shortfallQuantity` (`:812-817`) use the shrink-adjusted figure. `sale.paidQuantity` is reduced by `elevatorScaleShrink` (`:751-768`). Any positive shortfall triggers the cash penalty (`:834-860`), `forwardDefaultOutcome` standing hit, blacklist and reputation loss (`:861-916`), and `status: 'defaulted'` (`:926-941`).
- **Effect:** a fully delivered but above-dry-gate lot is reported as a default, debits cash for a buyback, and blacklists the buyer — the opposite of "conforming delivery settles at the variant price". Grade/shrink is already charged once by `sellSpotLot`; this double-counts it.
- **Fix:** compute shortfall from `grossDeliveredQuantity`, keep `paidQuantity` only for revenue and shrink accounting, and add a seeded test with a ~15.5%-moisture corn lot under a 15% contract ceiling asserting `shortfallQuantity === 0`, `status === 'settled'` and no `CONTRACT_DEFAULT` notice.

## F-03 — High — calibrated roll/cancel fees bypassed by caller-controlled defaults

- **Evidence:** `roll_forward_contract` passes `numberArg(input, 'feeCentsPerUnit', 0)` (`src/farmbench/tools/registry/advanced-systems.ts:904`) into `contractRollOutcome`, whose `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`, midpoint 4¢/bu from `calibrated-finance.ts:56-60`) applies only when the argument is undefined. `cancel_forward_contract` likewise passes `numberArg(input, 'cancelFeeCents', 0)` (`advanced-systems.ts:1036`), bypassing `htaShortfallCancellationFeeCentsPerBu()` (10–15¢/bu, `calibrated-finance.ts:63-69`). The tools do post whatever fee they are given (`:920-948`, `:1052-1093`).
- **Effect:** an agent can roll and cancel fee-free by omitting the argument, or set an arbitrary fee; the published calibrated fee band never lands in cash. This is a caller-controlled cost on a supposedly engine-set mechanic. [[lat.md/validity#Calibration and performance]]
- **Fix:** omit the fee argument when absent so the engine default applies; if an override is required, bound it to `CONTRACT_FEE_BANDS` and reject out-of-band values. Add a test asserting an omitted fee debits the band midpoint.

## F-04 — Medium-High — `MIN_PRICE_FEE_BPS` is dead

- **Evidence:** `MIN_PRICE_FEE_BPS = 150` is defined at `src/farmbench/engine/marketing-contracts.ts:43`; a grep across `src/` and `tests/` finds no other reference (no re-export, no caller). The live min-price signing fee uses `minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu()` (`marketing-contracts.ts:336-370`), reading `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45,80-90`). [[lat.md/marketing-channels#Forward contracts and collections]] names the dead constant as pricing minimum-price terms.
- **Effect:** an agent reading the docs predicts a 150 bps fee but is charged ~26.5¢/bu; the documented constant cannot be observed or relied upon.
- **Fix:** delete `MIN_PRICE_FEE_BPS` and correct the doc link, or wire it into the signing fee (e.g. bound the calibrated premium/service sum by 150 bps) and add a test that the charged fee equals the documented formula.

## F-05 — Medium-High — shortfall "buyback" is a memo-only cash charge

- **Evidence:** the penalty ledger memo is `"Forward contract shortfall: ... (later sales liened to <buyer>; no lock mechanism — ledger memo only)"` (`src/farmbench/engine/marketing-contracts.ts:838`); the posting is `marketing` debit / `cash` credit (`:834-860`). No payable, lien, buyback inventory or scheduled obligation is created; `forwardDefaultOutcome` (`:865-870`) and standing updates (`:861-916`) are the only other effects. [[lat.md/finance#Ledger]]
- **Effect:** the persona's "shortfall buyback" never buys anything back and does not encumber future sales; the agent is simply debited `spot + 15¢` and told the lien is narrative. Combined with F-02 it can fire on grain that was actually delivered.
- **Fix:** either open an `accounts_payable` obligation and genuinely lien later same-crop sales, or rename the mechanic to a shortfall penalty and remove the lien claim; publish `buybackCents`/`payableId` and an `enablingTool` to the observation.

## F-06 — Medium — fee bands, variant quotes, grades and buyer standing are not observable

- **Evidence:** `get_market_offers` returns only `spotPriceCents` and `forwardOfferPriceCents` (`src/farmbench/tools/registry/observe.ts:1321-1356`); `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) has no tool caller; `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) is not returned; `buildObservation`'s `buyerStanding` is apiary-only (`observe.ts:222,760`) and grain standing needs `get_market_standing` (`registry/market-channels.ts:184-203`). The `contract_sale` lever has relevance `5` (`profit-opportunities.ts:498-502`) inside an eight-item slice (`observe.ts:45,1215-1222`). [[lat.md/tool-catalog#Markets and logistics]]
- **Effect:** the agent cannot compare locked vs spot vs spread vs floor, cannot predict grade haircuts or fees, and will not see a buyer blacklist unless it knows a separate tool exists.
- **Fix:** add `contractQuotes`, `feeBands`, `gradeDiscounts` and `counterpartyStanding` to `get_market_offers`/`Observation`, with `enablingTool: 'sign_marketing_contract'`; raise `contract_sale` relevance when an offer and deliverable inventory coexist.

## F-07 — Medium — no settlement receipt or enabling tool

- **Evidence:** settlement writes `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents`, `shortfallQuantity` and `settlementCents` to the contract (`marketing-contracts.ts:926-941`) and deadlines exist (`observe.ts:1711-1736`), but no tool returns those fields as a receipt and `contract_delivery` deadlines carry no `enablingTool` (`:1716-1722`). Only raw `...market` via `get_market_offers` exposes them (`registry/observe.ts:1362-1368`).
- **Effect:** an agent cannot cheaply verify which variant produced which cash amount, or what to call next to settle — settlement is invisible until it happens.
- **Fix:** add `get_contract_settlement` returning per-contract price, grade, fees, posting account and ledger id, and attach it as `enablingTool` on both contract deadlines and the `CONTRACT_DEFAULT` notice.

## F-08 — Medium-High — no contract-specific fixed-seed evidence

- **Evidence:** `src/farmbench/runner/scripted.ts` has no `sign_marketing_contract`/`price_hta`/forward call; `docs/reference/scripted-year-baseline.json:14-45` reports profit only (seed 1 +435,967¢) with one harvested lot and no contract fields. `README.md:3-7,43-48` lists only `noop_loop` and `scripted_farm_year`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** nothing in the committed artifacts shows a contract's premium, floor, spread, grade or shortfall landing in NAV, cash or standing; the entire lens rests on source tracing alone.
- **Fix:** add a `contract_variants_year` driver and committed `docs/reference/contract-variants-baseline.json` with per-variant `settlementCents`, account, `receivableCents`, standing and terminal NAV, plus one-at-a-time golden deltas for premium/floor/basis/grade/shortfall ([[lat.md/validity#Publication gates]]).

## F-09 — Info (probe limitation) — single `--seed 1` probe ran but covered no contract

- **Evidence:** `FARMBENCH_DATA_DIR=/tmp/opencode/farmbench-probe-data /workspace/.tools/bun run farmbench run --seed 1` output: `$ bun src/farmbench/cli.ts run --seed "1"`, `run started` / `run completed` (`tool: noop_loop`), `steps: 1460`, `finalHash: 21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`, `navCents: 20052656`. The brief anticipated `EIO reading ".../src/farmbench/core/rng.ts"`; it did **not** occur on this one attempt, so no EIO failure is claimed.
- **Effect:** the clock and dispatcher are confirmed at 1460 steps, but no contract tool was invoked, so the probe cannot confirm or refute any contract finding. No result was fabricated.
- **Fix:** once a contract driver exists (F-08), rerun `--seed 1` through `createRun` → `createSession` → `invokeTool` with `sign_marketing_contract` and `price_hta`, and commit the observed tool results.

## F-10 — Info — stale validity prose versus committed baseline

- **Evidence:** `[[lat.md/validity-evidence#Baselines]]` says the script is "profitable on one of the three seeds" and later "unprofitable on all three seeds", whereas `docs/reference/scripted-year-baseline.json:19,21,30,31,40,41` marks all three seeds `profitable: true` with positive `profitCents`.
- **Effect:** an agent calibrating expectations from the docs gets contradictory profitability guidance; neither version says anything about contract settlement.
- **Fix:** reconcile the doc text with the artifact and add the contract baseline from F-08 to the same validity-evidence section.

## F-11 — Info (works) — `priceHtaContract` is not an advisory quote helper

- **Evidence:** `priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:427-478`) is called by the `price_hta` tool (`src/farmbench/tools/registry/markets.ts:927-939`); it writes `priceCentsPerUnit` and `htaPriced: true` into `market.contracts` (`:460-477`). `settleDueForwardContracts` reads `!contract.htaPriced` and `contract.priceCentsPerUnit` (`marketing-contracts.ts:675-683`), so a locked HTA price reaches cash. The suspected "advisory helper on a different settlement formula" seam is disproven.
- **Effect:** locked HTA is a real variant; no fix is needed for reachability (only for observability, F-06/F-07).
- **Fix:** add a regression test asserting an HTA priced at spot `P` settles at `P` (grade-adjusted) even if delivery-day spot moves, to keep the seam from regressing.

## Recommended fix order

1. **F-12** — bound caller `floor`/`basis` to an engine-derived band so a contract cannot mint cash; this is the only finding that can create value from nothing.
2. **F-02** — stop counting shrink as shortfall; this is the only finding that makes a correct delivery look like a default with a real cash debit.
3. **F-03** — restore engine-set roll/cancel fees so calibrated contract economics are not caller-zeroable.
4. **F-05, F-04** — make the buyback mechanic honest and align the documented min-price fee with the one actually charged.
5. **F-06, F-07** — expose variant quotes, fee bands, grades, standing and settlement receipts through the public observation/tool surface so the agent can perceive and verify each variant.
6. **F-08** — add the contract-variants driver and committed baseline; rerun `--seed 1` (F-09) and require the per-variant NAV/cash deltas in validity gates.
7. **F-10** — reconcile the stale validity-evidence prose with the committed artifacts and the new contract baseline.
8. **F-01, F-11** — preserve and regression-test the verified working settlement and `price_hta` paths.
