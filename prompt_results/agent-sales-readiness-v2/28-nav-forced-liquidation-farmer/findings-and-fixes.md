# Findings and fixes — nav-forced-liquidation farmer

Source-verified re-audit of the book-value / haircut / realized-sale loop against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; work-order binding, sale settlement, NAV assembly, rankability and terminal-liquidation helpers were followed to live callers. The fixed-seed probe could not run (three attempts: EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`); no live model provider was used and no result was fabricated. Profit evidence comes from `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Single `navCore` fold makes both bases, haircuts, ecosystem NAV and `scoreFarmRun` genuinely live and consistent. | 2, 4–6 |
| F-02 | **High** | Terminal liquidation payout seam has no production caller; haircuts never post liquidation cash. | 5, 7, 8 |
| F-03 | Medium-High | No book-to-realized reconciliation: inventory/growing/harvest use three different price pipelines. | 2, 3, 5, 6, 8 |
| F-04 | Medium | Growing-crop bucket is haircut twice (0.85 × 0.85) on the forced basis. | 2, 3, 5, 6 |
| F-05 | Medium | Observation hides book buckets, basis, rankability and any liquidation opportunity. | 1, 7 |
| F-06 | Medium | Par buckets (receivables/prepaid/coop/land-enterprise/lease-rent) carry forced NAV with no realization path. | 2, 5 |
| F-07 | Info/Low (probe) | Fixed-seed probe unreproducible; no runtime liquidation or NAV delta observed. | 8 |
| F-08 | Low | Profit prose disagrees with the committed baseline JSON. | 8 |
| F-09 | Info (works) | Real sale settlement, caller-price rejection, engine quote plus grade/reputation, cash/ledger/reputation mutation. | 3, 8 |

---

## F-01 — Info (verified working, no fix required)

- `collectRawSums` (`src/farmbench/engine/scoring.ts:371-451`), `assembleNav` (`:453-531`) and `navCore` (`:533-538`) are the single fold used by `computeNav` (`:542-546`), `forcedLiquidationNav` (`:699-705`) and `forcedLiquidationBreakdown` (`:757-762`). `FORCED_LIQUIDATION_HAIRCUTS` (`:562-584`) and `RAW_HAIRCUTS` (`:590-610`) share the same keys; `SCORING_POLICY_HASH` (`:623-633`) versions both. `scoreFarmRun` forces the forced basis for non-`completed` outcomes (`:726-743`) and always returns both bases (`:750-751`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- **Effect:** the prompt's suspected "scoring-only math disconnected from `computeNav`" is false. **Fix:** keep the single-fold invariant and add a regression test that the two tables' key sets stay identical.

## F-02 — High — terminal liquidation payout is unwired

- **Evidence:** `terminalNavAssessment` (`scoring.ts:1009-1031`), `terminalSettlementPayout` (`:1053-1110`) and `terminalLiquidationBeatsHolding` (`:1119-1134`) have no `src/` caller outside scoring's own calls at `:1059,1124`; references are public barrels and tests. No `payoutCents` reaches the ledger. For `completed` runs the forced basis is not used at all (`:740-743`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- **Effect:** haircuts select a reported basis for bankrupt/interrupted runs but never convert assets to cash, so "book value buckets and haircuts agree with what sales actually realize" is unproven at termination.
- **Fix:** call `terminalSettlementPayout` from the terminal run path (`season/attempt.ts`/`persistence/run-store.ts`) and post `payoutCents`; make the exploit probe consume `terminalNavAssessment` on live state.

## F-03 — Medium-High — no book-to-realized reconciliation

- **Evidence:** `collectRawSums` prices inventory at `lot.valueCents` (`scoring.ts:371-451`) and growing crops via `growingCropValueCents` (`crop-valuation.ts:42-62`), while sales settle through `settledLotPriceCents` (`market-sale-paths.ts:109-191`) → `sellSpotLot` (`engine/markets.ts:567-750`), and harvest book value comes from `crop-completion.ts:1129-1132`. No live caller compares them.
- **Effect:** a lot can move from book to cash with an arbitrary, unobserved delta; the persona's central claim cannot be verified from observations.
- **Fix:** add `navRealizationReport(state)` plus a settlement receipt (book value, quote, grade factor, cash delta, NAV delta) in `get_nav_breakdown` and the attempt manifest, with a bounded seeded counterfactual.

## F-04 — Medium — growing value is haircut twice

- **Evidence:** `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85` is applied inside `growingCropValueCents` (`crop-valuation.ts:18,56-61`), then `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85` (`scoring.ts:569`) in `assembleNav`; `perennial` is haircut once (`:570`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- **Effect:** forced NAV marks standing crops at 0.7225 of the biological estimate while holding NAV uses 0.85, so the published haircut table understates the actual book-to-forced divergence.
- **Fix:** remove the in-helper haircut and let the published table be the only discount authority; recalibrate the book estimate against harvest lot values.

## F-05 — Medium — observation omits buckets, basis and rankability

- **Evidence:** `Observation.finance` has `navCents` only (`observe.ts:1098,1131,1273-1274`); grep of `observe.ts` finds no `navBasis`, `forcedNavCents` or `isRankable`. `PROFIT_OPPORTUNITIES` has no liquidation entry ([[lat.md/tool-catalog#Tool catalog#Observation and memory]]). `RANKABLE_OUTCOMES` is live in `season/orchestration.ts:575` and `public/ops-runner.ts:140`.
- **Effect:** an agent cannot tell from its observation what book buckets it holds, which basis is in force, whether the run will rank, or that liquidation is available.
- **Fix:** add `navBasis`, `forcedNavCents`, bounded `navBuckets`, `outcome` and `isRankable` to `Observation`, plus a `liquidate_book_assets` opportunity with `enablingTool:'get_nav_breakdown'`.

## F-06 — Medium — par book adjustments have no realization path

- **Evidence:** `FORCED_LIQUIDATION_HAIRCUTS` sets `receivables`, `prepaid`, `coop`, `landEnterprise` and `leaseRent` to 1 (`scoring.ts:571-573,580-583`; holding 1 at `:599-609,608-609`). No sale path settles these adjustments. [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Effect:** forced NAV carries value that no liquidation converts to cash; these buckets are cosmetic from the realization standpoint, which is exactly the surface this persona audits.
- **Fix:** add explicit haircut keys or an `unrealizableBookOnly` flag for these components and document the par decisions; gate any book-only value on a real sale path.

## F-07 — Info/Low — fixed-seed probe unavailable

- **Evidence:** three attempts: `bun run farmbench run --seed 1` → `EIO reading ".../cli/commands/report.ts"`; retry → `Script not found "farmbench"`; `bun src/farmbench/cli.ts run --seed 1` → `EIO reading ".../cli/commands/smoke.ts"`. No result was fabricated.
- **Effect:** no runtime confirmation of liquidation or NAV deltas; this is an evidence gap, not a product defect claim. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** re-run on a stable filesystem and publish observed cash/NAV deltas.

## F-08 — Low — profitability prose disagrees with the committed JSON

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650c; `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275c.
- **Effect:** an agent sizing a liquidation strategy from prose sees different economics than the artifact supports.
- **Fix:** regenerate the prose from the JSON and extend `reference:check` to enforce agreement.

## F-09 — Info (verified working, no fix required)

- `sell_spot` rejects caller prices (`markets-tool-sell-spot.ts:132-144`), quotes from `counterpartySalePriceCents`/`settledLotPriceCents` (`:151-162,398-431`) and settles the graded lot via `sellSpotLot` (`:476-496`) with friction posted (`:504-536`).
- `sellSpotLot` (`engine/markets.ts:567-750`) consumes inventory and balances the ledger; `computeNav` folds cash (`scoring.ts:371-546`). `recordSaleReputation` mutates standing (`reputation.ts:154-161`). [[lat.md/events-markets#Markets and prices]]

## Resolved since v1

- v1's read-only ecosystem NAV is fixed: `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:562`) now feeds `ecosystemCreditsNavCents` (`:385-401`), which is scored at `src/farmbench/engine/scoring.ts:409-411,474-475` with a 0.5 forced haircut (`:578-579`) and included in `navAssetTotalCents` (`:783`).
- v1's double-haircut/NAV-fold suspicion about `computeNav` vs `forcedLiquidationNav` is disproven in current source: one `navCore` fold at `scoring.ts:533-538`, shared keys at `:562-610`.
- v1's "all fixed seeds unprofitable" baseline claim is gone: `docs/reference/scripted-year-baseline.json:14-44` shows seed 1 unprofitable and seeds 2–3 profitable (prose still drifts, F-08).
- v1's par-only environmental/honey book adjustments are now explicitly documented as non-scoring `stewardshipSignals` (`scoring.ts:646-647,681-697,752`) rather than silently affecting the basis.

## Recommended fix order

1. **F-02** — wire terminal liquidation payout into the run lifecycle so haircuts have a real cash consequence (the core persona promise).
2. **F-03, F-04** — add book-to-realized reconciliation and remove the duplicate growing-crop haircut so published discounts mean what they say.
3. **F-05** — expose buckets, basis, rankability and a liquidation opportunity in `Observation`.
4. **F-06** — make par-only buckets explicit or realizable.
5. **F-07, F-08** — repair the probe and re-sync the baseline prose; preserve F-01/F-09's verified mechanics with regression guards.
