# Findings and fixes — nav-forced-liquidation-farmer

Severity-ranked findings from a source-verified audit of the book-value / haircut / realized-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; work-order binding, sale settlement, NAV assembly, rankability and the terminal-liquidation helpers were all followed to live callers. The intended fixed-seed `--seed 1` probe could not complete (exact errors in F-08), so no live model provider was invoked and no runtime result was fabricated; profit evidence comes from the committed `docs/reference/scripted-year-baseline.json`. The prompt's headline suspicion is **largely disproven** — the haircut math is live and shared with `computeNav` — but three real transmission gaps remain.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Single `navCore` fold makes `computeNav`, `forcedLiquidationNav`, `FORCED_LIQUIDATION_HAIRCUTS` and `scoreFarmRun` genuinely live and consistent. | 2, 5, 6 |
| F-02 | **High** | `ecosystemNavCents` is read-tool-only and never enters `computeNav`, contradicting the design doc. | 1, 4, 6 |
| F-03 | **High** | Terminal liquidation payout seam (`terminalSettlementPayout`, `terminalNavAssessment`, `terminalLiquidationBeatsHolding`) has no production caller; haircuts never post cash. | 5, 7, 8 |
| F-04 | Medium-High | No book-to-realized reconciliation: growing/inventory book values use different price pipelines than `sellSpotLot` cash. | 2, 3, 6, 8 |
| F-05 | Medium | Growing-crop bucket is double-haircut (0.85 × 0.85) on the forced basis while perennial gets one haircut. | 2, 3, 6 |
| F-06 | Medium | Observation hides book buckets, basis and rankability; no liquidation opportunity is projected. | 1, 7 |
| F-07 | Medium | Environmental-quality, coop/prepaid/receivables adjustments enter forced NAV at par with no realization path. | 2, 5, 6 |
| F-08 | Info | Fixed-seed probe unavailable (no `bun` on PATH; explicit binary aborts with canonical-JSON `undefined`); artifact used instead. | 8 |
| F-09 | Info (works) | Real sale settlement: caller prices rejected, engine quote + grade/standing used, cash/receivables/ledger/reputation mutated. | 3, 8 |

---

## F-01 — Info (works) — dual-basis NAV is live, not a dead seam

- **Evidence:** `computeNav` (`src/farmbench/engine/scoring.ts:477-482`), `forcedLiquidationNav` (`:578-583`) and `forcedLiquidationBreakdown` (`:634-639`) all route through `navCore → collectRawSums → assembleNav` (`:325-474`); `FORCED_LIQUIDATION_HAIRCUTS` (`:497-512`) and `RAW_HAIRCUTS` (`:518-533`) share the same 14 keys. Live callers: `engine/facade.ts:299-310` (basis switch on bankruptcy), `scoring.ts:619-620` (basis by outcome), `engine/state/nav.ts:29-70`, `persistence/run-store.ts:426`, `season/attempt.ts:521`, `runner/scripted.ts:781`, `engine/finance/lending-night.ts:120,136`, `tools/registry/finance.ts:980`. [[lat.md/scoring#NAV and outcomes]]
- **Effect:** the prompt's suspected "scoring-only math disconnected from `computeNav`" is false; bankruptcy forces the forced basis in snapshots and scores, and the haircut table is versioned in `SCORING_POLICY_HASH` (`:535-556`).
- **Fix:** none required; keep the single-fold invariant and add a regression test asserting the two tables' key sets stay identical.

## F-02 — High — ecosystem credit NAV is reported but never scored

- **Evidence:** `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:313-322`) has exactly one production caller, the read-only `get_ecosystem_markets` tool (`tools/registry/advanced-systems.ts:172-207`, figure at `:190-202`). `RawNavSums` (`scoring.ts:94-114`), `NavBreakdown` (`:33-58`) and `collectRawSums` (`:325-392`) have no ecosystem field; `FORCED_LIQUIDATION_HAIRCUTS` (`:497-512`) has no ecosystem key. [[lat.md/marketing-channels#Ecosystem markets]] claims it "carries credit value into NAV".
- **Effect:** verified credits raise cash through `financial-lifecycle.ts:245-264`, but their documented book value is invisible to `computeNav` and the score; the tool's net figure (gross less registry fee) cannot be reconciled to the gross cash posting.
- **Fix:** add `ecosystem` to all four bucket structures plus `collectRawSums`, `assembleNav`, both haircut tables and `navAssetTotalCents`; settle the registry fee and clawback so reported NAV matches realized cash; add a seeded verification test.

## F-03 — High — terminal liquidation payout is unwired

- **Evidence:** `terminalNavAssessment` (`scoring.ts:876-898`), `terminalSettlementPayout` (`:920-976`) and `terminalLiquidationBeatsHolding` (`:985-1001`) have no `src/` caller outside themselves; references are public re-exports (`public/engine.ts:861`, `public/engine-core.ts:147`), tests, and a hand-built literal-object exploit calc (`validity/exploits.ts:388-392,467-473`). Their helpers `deferredSaleClawbackCents` (`:807-818`), `accruedLiabilitiesCents` (`:831-839`) and `liquidationWindowOpen` (`:845-865`) are only called from that dead path.
- **Effect:** haircuts select a reported forced basis for bankrupt/interrupted runs but no liquidation cash is posted, and the anti-gaming probe uses literal numbers instead of live state. For `completed` runs the forced basis is not used at all (`scoring.ts:619-620`).
- **Fix:** call `terminalSettlementPayout` from the terminal run path (`season/attempt.ts:521` / `persistence/run-store.ts:426`) and post `payoutCents` to the ledger; make `validity/exploits.ts` consume `terminalNavAssessment` on real state.

## F-04 — Medium-High — no reconciliation between book buckets and realized proceeds

- **Evidence:** `collectRawSums` prices inventory at `lot.valueCents` (`scoring.ts:330-338`) and growing crops via `growingCropValueCents` (`crop-valuation.ts:34-54`, `scoring.ts:713-742`), but a sale settles through `settledLotPriceCents` (`engine/market-sale-paths.ts:101-192`) and `sellSpotLot` (`engine/markets.ts:376-502`) using the market quote, grade, quality factor, counterparty reputation and friction (`tools/registry/markets.ts:425-438,440-469,544-565`). Harvest book value comes from a third pipeline (`crop-completion.ts:1067-1104`). No live caller compares them.
- **Effect:** the persona's central claim — that book buckets, haircuts and realized sale value agree — is unproven; a lot can move from book to cash with an arbitrary, unobserved delta.
- **Fix:** add `navRealizationReport(state)` and a settlement receipt (book value, quote, grade factor, cash delta, NAV delta) surfaced in `get_nav_breakdown` and the attempt manifest; add a seeded counterfactual asserting a bounded delta.

## F-05 — Medium — growing value is haircut twice on the forced basis

- **Evidence:** `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85` is applied inside `growingCropValueCents` (`crop-valuation.ts:10,48-53`), then `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85` (`scoring.ts:504`) is applied in `assembleNav`; `perennial` is haircut once (`:505`). [[lat.md/scoring#NAV and outcomes]]
- **Effect:** forced NAV marks standing crops at 0.7225 of the biological estimate while holding NAV uses 0.85; published haircut policy understates the true book-to-forced divergence for growing crops.
- **Fix:** remove the in-helper haircut and let `FORCED_LIQUIDATION_HAIRCUTS` be the single discount authority; calibrate the remaining book estimate against `crop-completion.ts:1102-1104` lot values.

## F-06 — Medium — orientation omits buckets, basis and rankability

- **Evidence:** `Observation.finance` has only `cashCents`, `debtCents`, `operatingLineCents`, `navCents` (`engine/observe.ts:1236-1246`); the opportunity set (`:1215-1222`, `engine/profit-opportunities.ts:18-296`) has `direct_sale`/`specialty_sale`/`contract_sale` but no `sell_spot`/`settle_elevator`/liquidation entry. `RANKABLE_OUTCOMES` (`runner/rankability.ts:9`) is live only in publication code (`season/reports.ts:120,168`; `season/orchestration.ts:575`; `validity/gates.ts:300`).
- **Effect:** an agent cannot tell from its observation what the book buckets are, which basis is in force, whether its run will rank, or that a liquidation sale is available this phase; it must know about `get_nav_breakdown` out of band.
- **Fix:** add `navBasis`, `forcedNavCents`, bucket fields, `outcome` and `isRankable(...)` to the observation; add a `liquidate_book_assets` opportunity with `enablingTool: 'get_nav_breakdown'` / `tool: 'sell_spot'`.

## F-07 — Medium — par book adjustments have no realization path

- **Evidence:** `environmentalQualityBreakdown` (`scoring.ts:233-323`) writes structure-condition, soil, neighbour-standing and honey-grade adjustments into `assembleNav` at par in both bases (`:436,455`); `FORCED_LIQUIDATION_HAIRCUTS` sets `receivables`, `prepaid` and `coop` to 1 (`:506-508`). No sale path settles these adjustments ([[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]).
- **Effect:** forced NAV can carry value that no liquidation converts to cash; standing/honey-grade book values are cosmetic from the realization standpoint, which is exactly the surface this persona audits.
- **Fix:** add explicit haircut keys or an `unrealizableBookOnly` flag for these components and document the par decisions; gate any honey-grade/standing book value on a real sale path.

## F-08 — Info — fixed-seed dispatcher probe unavailable

- **Evidence:** one attempt with `bun run farmbench run --driver scripted_farm_year --seed 1` failed as `bun: command not found` (exit 127); the single executed attempt `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` printed `run started` and then `Canonical JSON does not allow values of type undefined`, `error: script "farmbench" exited with code 1`. The brief's expected `EIO reading .../rng.ts` was not observed with this binary. No score or cash delta was produced.
- **Effect:** runtime unreproducibility prevents a live confirmation of settlement; profit/settlement evidence rests on source caller chains and `docs/reference/scripted-year-baseline.json:16-44` (seed 1 `+435,967` cents, `profitable:true`, one harvested lot). Note `lat.md/validity-evidence.md:11` still says only one of three seeds is profitable (doc drift). [[lat.md/validity-evidence#Baselines]]
- **Fix:** find the `undefined` entering canonical JSON at the opening/terminal hash boundary, make the seed-1 probe deterministic, then regenerate the baseline and re-run this audit with the observed result.

## F-09 — Info (works) — sale settlement, caller-price rejection and buyer standing are real

- **Evidence:** `sell_spot` rejects `priceCents` (`tools/registry/markets.ts:185-194`) and uses engine quotes plus `settledLotPriceCents` (`:200-217,440-469`; `engine/market-sale-paths.ts:101-192`); `sellSpotLot` posts cash/receivables, reduces the lot and balances the ledger (`engine/markets.ts:376-502`); `recordSaleReputation` mutates buyer standing from the live sale path (`engine/reputation.ts:154-161`; `tools/registry/markets.ts:539-543`); `sell_forage` ignores caller prices (`markets.ts:945-1024`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** the realizable half of the loop works: a mid-season agent can convert a graded lot into cash and reputation at an engine-controlled price, and the cash reaches NAV through `collectRawSums` (`scoring.ts:330-372`).
- **Fix:** none required; extend the same discipline to the terminal liquidation path (F-03) and expose a settlement receipt (F-04).

## Recommended fix order

1. **F-03** — wire terminal liquidation payout into the run lifecycle so haircuts have a real cash consequence (the core persona promise).
2. **F-02** — add the ecosystem bucket so every documented credit value is actually scored and can be haircut.
3. **F-04, F-08** — add book-to-realized reconciliation/settlement receipts and make the seed-1 probe reproducible; verify the deltas with a fresh baseline.
4. **F-05** — remove the duplicate growing-crop haircut so one published table owns liquidation discounting.
5. **F-06, F-07** — surface buckets/basis/rankability/liquidation opportunities in the observation, and make par book adjustments explicit or realizable.
6. **F-01, F-09** — preserve the verified-working NAV fold and sale-settlement mechanics with regression guards while the above land.
