# Findings and fixes — forward HTA min-price farmer (v2)

Severity-ranked findings from an original, source-verified audit of the four-variant forward-contract loop. Every section-4 symbol and every named helper was opened in current source and its callers traced across `src/` and `tests/`, including dispatcher registration, the live tick, ledger/receivable postings, NAV inputs and buyer standing. One fixed-seed probe was attempted and failed three times with injected I/O errors (F-07); no runtime result is fabricated and no live model provider was used. V1 gaps now closed are listed under **Resolved since v1**.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium-High** | A moisture-gate-skipped lot stays in inventory but still counts as shortfall, triggering a buyback payable, blacklist and `CONTRACT_DEFAULT`. | 5, 7 |
| F-02 | **Medium** | Fee bands, variant quotes, grade haircuts and buyer standing are absent from observation; `contractFeeBandMenu()` has no tool caller. | 1, 3 |
| F-03 | **Medium-High** | No contract-specific driver or committed artifact; the reference year never signs a contract. | 8 |
| F-04 | **Medium** | No settlement receipt tool or enabling tool on contract deadlines; per-variant cash is only in raw market state. | 6 |
| F-05 | **Low** | Prose baseline (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) disagrees with the committed JSON profits. | 8 |
| F-06 | **Info** | Fixed-seed probe unreproducible: three attempts failed with injected EIO / transient module errors. | all |
| F-07 | **Info (works)** | Four variants sign, price and settle real cash/receivables with caller prices rejected, clamped floors/basis, graded moisture/shrink and a real shortfall payable. | all |
| F-08 | **Info (works)** | `priceHtaContract` is not advisory: `price_hta` mutates state and settlement reads `htaPriced`, disproving the suspected dead seam. | 4 |

---

## F-01 — Medium-High — moisture-skipped grain is still defaulted

- **Evidence:** `settleDueForwardContracts` skips a lot that exceeds `maxMoisturePct` (`src/farmbench/engine/marketing-contracts.ts:977-986`) or the severe-moisture gate (`:969-975`) without consuming it, but `grossDeliveredQuantity` is incremented only for delivered lots (`:1053-1057`) and `shortfallQuantity = contract.quantity - grossDeliveredQuantity` (`:1064-1068`). Any positive shortfall posts the buyback payable (`:1086-1129`), blacklist and `CONTRACT_DEFAULT` notice (`:1131-1212`).
- **Effect:** a conforming-but-wet delivery that fails the gate is penalized as if the grain never existed — cash debit, blacklist and reputation loss — while the lot remains sellable elsewhere. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Fix:** exclude gate-rejected bushels from the default path (or consume them with a `dry_batch` enabling notice) and add a seeded test with a 15.5%-moisture corn lot under a 15% ceiling asserting `shortfallQuantity === 0`, `status==='settled'` and no buyback.

## F-02 — Medium — variant quotes, fee bands, grades and standing are not observable

- **Evidence:** `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) returns only spot/forward prices; `contractFeeBandMenu()` (`src/farmbench/engine/marketing-contracts.ts:51-84`) has no tool caller; `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts`) is not returned; `buildObservation` (`observe.ts:1179-1249`) has no `buyerStanding` for grain (the only `buyerStanding` is apiary-specific at `observe.ts:273,580,722,773`).
- **Effect:** the agent cannot compare locked vs spot vs spread vs floor, cannot predict the min-price fee or grade haircut, and will not see a buyer blacklist unless it knows `get_market_standing` exists. [[lat.md/tool-catalog#Markets and logistics]]
- **Fix:** add `contractQuotes`, `feeBands` (from `contractFeeBandMenu()`), `gradeDiscounts` and `counterpartyStanding` to `get_market_offers`/`buildObservation` with `enablingTool:'sign_marketing_contract'`.

## F-03 — Medium-High — no contract-specific season evidence

- **Evidence:** `src/farmbench/runner/scripted.ts:721-725` calls `sell_spot` only; `docs/reference/scripted-year-baseline.json`'s `mechanicScenarios` list contains `pulse_grain_sale`, `grade_moisture_settlement`, `futures_options_settlement` and others but no contract variant row.
- **Effect:** no committed proof that a premium, floor, basis spread, grade haircut or shortfall lands in cash, receivables, NAV or standing. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add a `contract_variants_year` driver and `docs/reference/contract-variants-baseline.json` with per-variant `settlementCents`, account, `receivableCents`, standing and terminal NAV, plus one-at-a-time golden deltas. [[lat.md/validity#Publication gates]]

## F-04 — Medium — no settlement receipt or enabling tool

- **Evidence:** settlement writes `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents`, `shortfallQuantity` and `settlementCents` to the contract (`marketing-contracts.ts:1223-1238`), but no tool returns them as a receipt and contract deadlines in `buildObservation` carry no `enablingTool`; only raw `...market` through `get_market_offers` (`observe.ts:1324`) exposes them.
- **Effect:** an agent cannot cheaply verify which variant produced which cash or what to call next to settle.
- **Fix:** add `get_contract_settlement` returning price, grade, fees, shortfall, posting account and ledger id, and attach it as `enablingTool` on contract deadlines and `CONTRACT_DEFAULT` notices.

## F-05 — Low — prose baseline drifts from the artifact

- **Evidence:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] report −478,835 / +945,707 / +1,469,650 cents; `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275.
- **Effect:** an agent calibrating expectations from prose gets figures that do not match the artifact, and neither mentions contracts.
- **Fix:** regenerate prose and artifact together and assert agreement in `scripts/check-reference-year.ts`. [[lat.md/validity#Calibration and performance]]

## F-06 — Info — fixed-seed probe unreproducible

- **Evidence:** three attempts of `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` failed with `EIO reading ".../cli/commands/smoke.ts"`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading ".../cli/commands/report.ts"` and `EIO reading ".../version.ts"`. The brief documents this 9p/EIO pattern; nothing was fabricated.
- **Effect:** no runtime transcript of a contract tool call; findings are source- and artifact-verified.
- **Fix:** re-run on a stable filesystem in CI and commit the transcript. [[lat.md/validity-evidence#Baselines]]

## F-07 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `signForwardContract` (`marketing-contracts.ts:357-653`) persists all five variants with `pricingVariant` (`:594-601`); caller `price`/`priceCents` rejected at `src/farmbench/tools/registry/markets.ts:345-363`.
  - `settleDueForwardContracts` (`marketing-contracts.ts:713-1248`) is invoked every phase by `createMarketSystem` (`src/farmbench/engine/market-system.ts:247`) and posts cash/receivables through `sellSpotLot` (`:1040-1051`).
  - Floor/basis clamped to `FORWARD_TERM_BANDS` (`calibrated-finance.ts:53-56`) at `marketing-contracts.ts:499-533` with `ignoredArgs`; `MIN_PRICE_FEE_BPS` charged at `:560-563,648`; roll/cancel bands enforced at `:1289-1308,1355-1375` with tools passing fees only when positive (`advanced-systems.ts:931-939,1071-1079`).
  - Shortfall priced from gross quantity (`:1054-1068`) and posted as an `accounts_payable` buyback (`:1086-1129`); balanced ledger guard from [[lat.md/finance#Ledger]].
  - 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]).
- **Effect:** the four-variant loop is not cosmetic; the remaining debt is gate semantics, observability and evidence.
- **Fix:** none; preserve as regression assertions.

## F-08 — Info (verified working) — `priceHtaContract` is not advisory

- **Evidence:** `priceHtaContract` (`marketing-contracts.ts:659-710`) is called by the `price_hta` tool (`markets.ts:409-425`) and writes `priceCentsPerUnit` and `htaPriced:true` (`:692-708`); `settleDueForwardContracts` reads `contractPricingType` (`:924`) and keeps the locked price for a priced HTA (`:925-932`).
- **Effect:** the suspected "advisory helper on a different settlement formula" seam is disproven; locked HTA reaches cash.
- **Fix:** add a regression test that a priced HTA settles at its locked price (grade-adjusted) even if delivery-day spot moves. [[lat.md/marketing-channels#Forward contracts and collections]]

---

## Resolved since v1

All of the high-severity v1 findings for this persona were verified **fixed** in current source and are not reported as open:

- **Unbounded caller `floor`/`basis` could mint cash (v1 F-12):** now clamped to `FORWARD_TERM_BANDS` (`src/farmbench/engine/marketing-contracts.ts:499-533`; `src/farmbench/engine/calibrated-finance.ts:53-56`) with `ignoredArgs` reporting.
- **Scale shrink counted as shortfall (v1 F-02):** shortfall uses `grossDeliveredQuantity` (`marketing-contracts.ts:1054-1057,1064-1068`).
- **Roll/cancel fees caller-zeroable (v1 F-03):** engine bands enforced (`:1289-1308,1355-1375`) and tools pass fees only when positive (`advanced-systems.ts:931-939,1071-1079`).
- **`MIN_PRICE_FEE_BPS` dead (v1 F-04):** live at `marketing-contracts.ts:560-563,648`.
- **Buyback memo-only (v1 F-05):** real `accounts_payable` postings plus lien item (`:1086-1129,1178-1193`).
- **Invalid HTA/basis contract state (CHANGELOG "Unreleased"):** `pricingVariant` persisted (`marketing-contracts.ts:594-601`) and read by `contractPricingType` (`src/farmbench/engine/markets.ts:115-119`).
- **Baseline all-profitable claim (v1 F-10):** seed 1 now unprofitable in the JSON; residual numeric drift is F-05.

## Recommended fix order

1. **F-01** — stop treating moisture-gate-skipped grain as missing so an honest delivery is not defaulted.
2. **F-03** — add the contract-variants driver/artifact so premium, floor, spread, grade and shortfall reach published NAV evidence.
3. **F-02, F-04** — expose variant quotes, fee bands, grades, standing and settlement receipts through the public surface.
4. **F-05** — reconcile baseline prose with the artifact.
5. **F-06** — re-run the fixed-seed probe on a stable mount and keep F-07/F-08's verified mechanics as regression assertions.
