# Findings and fixes — stored-quality-aging farmer

Severity-ranked findings from a source-verified audit of the nightly-aging → regrade → drying → sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, work-order binding, settlement into cash/receivables/NAV/buyer standing, and the canonical tick systems were checked. The suspected dead/advisory seam (`grainGradeAfterStorageDays` / `grainGradeAfterDrying` computing a grade that never reaches the sale) is **mostly disproven**: both helpers have live production callers and the regraded grade reaches settlement. The real defects are a shadow grain-aging system, an uncalibrated grade ladder, and a blind observation surface. The fixed-seed probe unexpectedly succeeded here (real outcome in F-08); profit claims rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Documented `advanceStoredCropQuality` storability path skips ordinary grain; grain ages via a second, undocumented helper. | 2, 3 |
| F-02 | **High** | Live grain-aging ladder `floor(cumulative*10 + nightly*1000)` drops one grade per night; stored grain hits `feed` in ~3 nights. | 3, 7 |
| F-03 | Medium-High | No stored-days / grade / expected-degradation in observation; storage opportunity buried; no drying/aged-sale opportunity or alert. | 1, 5 |
| F-04 | Medium | `grainGradeAfterDrying` regrades only `high moisture`; cannot recover storage-aged grades; no grade-outcome preview. | 4 |
| F-05 | Medium | Premium per-unit book value can silence the grade floor at settlement, muting regrade-to-cash transmission. | 6 |
| F-06 | Medium | No fixed-seed early-vs-aged-vs-dried cash counterfactual or storage-timing scenario; docs drift on profitability. | 7, 8 |
| F-07 | Info (works) | Nightly lot mutation, drying regrade wiring, grade→quote→cash settlement, caller-price rejection, NAV and buyer-standing effects, profitable reference year. | all |
| F-08 | Info/Low | Probe environment flakiness; this run's `--seed 1` probe succeeded and its real outcome is recorded. | all |

---

## F-01 — High — documented storability path skips ordinary grain

- **Evidence:** `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:410-456`) early-returns lots without `storageQuality` (`:417-425`). Harvest attaches `storageQuality` only when `harvestQualityOverlay` yields a `quality` — potato, sugar-beet, alfalfa (`crop-quality.ts:321-399`) — written at `crop-completion.ts:1156-1159`. Ordinary grain lots carry `grade` and `valueCentsPerUnit` but no `storageQuality` (`crop-completion.ts:1077-1104`), so the nightly storability mutation skips them. Grain instead ages in the markets slot `market-system.ts:205-295` via `grainGradeAfterAging` (`markets.ts:541-559`), a different ladder and step rule. Both systems are in `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-35`). [[lat.md/crops#Crop quality and rotation memory]]
- **Effect:** the documented seam in [[lat.md/crops]] does not describe grain; the agent sees a single `grade` field mutated by a hidden second system with no provenance, and the 60/120/240-day storability curve (`crop-quality.ts:817-826`) never governs grain.
- **Fix:** choose one canonical grain-aging curve — either attach a `storageQuality` record to every `bu` harvest lot (storability from the grain-handling catalog) so `advanceStoredCropQuality` governs grain, or formally document `grainGradeAfterAging` as the grain path and deprecate the unused branch. Add `@lat` code refs from `market-system.ts` into `[[lat.md/crops#Crop quality and rotation memory]]` and a seed-1 regression test that a stored corn lot is regraded by exactly one system.

## F-02 — High — grain grade collapses one step per night

- **Evidence:** `grainGradeAfterAging` (`markets.ts:541-559`) sets `steps = Math.floor(cumulative*10 + nightly*1000)` (`:557`) over ladder `US No.1→2→3→feed` (`:528-534`). The market night shrink passes `nightly = (lot.quantity - quantity)/lot.quantity` (`market-system.ts:285-289`) where loss is `openAirExposureLossBu(quantity, days=1, rate=0.001, prepMultiplier)` (`drying.ts:163-198`, `market-system.ts:231-238`), so `nightly ≈ 0.001` → `nightly*1000 ≈ 1`. With no `storageQuality.storageLossPct` for grain, `cumulative = 0`, giving one ladder step per night.
- **Effect:** a stored grain lot reaches `feed` (12% `GRADE_DISCOUNTS` haircut) in ~3 nights regardless of storability, collapsing the multi-week timing decision and making late-aged and dried-late arms indistinguishable (F-06). [[lat.md/events-markets#Markets and prices]]
- **Fix:** calibrate `steps` to cumulative loss thresholds consistent with `grainGradeAfterStorageDays` (e.g. 0.05/0.15/0.30) rather than per-night 0.1% shrink; add a fixed-seed test that a stored corn lot stays US No.1/US No.2 for at least 30 nights and only gradually discounts.

## F-03 — Medium-High — no grade/degradation observation or timing opportunity

- **Evidence:** `Observation` (`observe.ts:444-607`) and `buildObservation` (`:667-707`) have no inventory/lots/grade/moisture/storage-loss slice. `get_inventory` does return raw lots (`tools/registry/observe.ts:333-356`) but no degradation forecast. The `storage` opportunity (`profit-opportunities.ts:59-64`) has relevance 0 (`:520-521`) and is eclipsed by the eight-item slice (`observe.ts:1215-1216`, `MAX_OBSERVED_OPPORTUNITIES = 8` at `:45`; a seed-1 probe confirmed `storage` is absent from the eight published opportunities); no drying or aged-sale opportunity exists. Alert sources (`:885-960,1964-2100`) never key on `storageLossPct`. [[lat.md/agent-readiness]]
- **Effect:** an agent relying on its main briefing cannot tell stored days, current grade, or projected grade, and is never nudged toward drying or a timed sale — the persona's entire edge is invisible by default.
- **Fix:** add an `inventoryLots` slice to `Observation` with `storedDays`, `grade`, `projectedGrade`, `gradeDiscountCents`; add `dry_and_sell_grain`/`settle_aged_lot` opportunities above the top-eight cutoff; publish a `get_lot_grade_outlook(lotId)` read tool using `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`).

## F-04 — Medium — drying regrade is wet-only and has no preview

- **Evidence:** `grainGradeAfterDrying` (`crop-quality.ts:798-807`) returns the input unchanged unless it is exactly `high moisture`; it cannot upgrade `US No.3`/`feed` from aging. It is genuinely wired at `drying.ts:247,656` and `storage.ts:478,608`, but `manage_storage` estimate data (`storage.ts:996-1019`) contains no projected grade; `dryGrainLot` reprices `valueCents` at pre-dry unit price on fewer bushels (`drying.ts:240-248`, `storage.ts:471-482`). Aeration regrades via moisture without repricing value (`drying.ts:656`), inconsistent with hot drying.
- **Effect:** "drying recovers sale price" holds only for wet-at-harvest lots, not the storage-aged lots this persona targets; the agent pays for drying before it can see the grade, and cannot compare drying cost against the discount recovered.
- **Fix:** extend drying reconditioning to recover one age step toward harvest grade (bounded by storability, preserving IP/malting designations); add `gradeBefore`/`gradeAfter`/`priceBefore`/`priceAfter` to the estimate response; unify aeration and hot-drying value repricing and document both in [[lat.md/crops]].

## F-05 — Medium — grade floor can be muted by premium book value

- **Evidence:** `settledLotPriceCents` (`market-sale-paths.ts:109-192`) sets `premiumSignalled` when per-unit value > market, factor/index > 1, or the grade is un-discounted (`:162-170`); then price = `max(settledValue, gradeAdjustedMarket)` (`:170-183`). Harvest lots set `valueCentsPerUnit = round(base_price × settledValueFactor)` (`crop-completion.ts:1102-1104`), so a premium-factor lot can settle above the regraded quote. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** an aged grade downgrade may not fully reduce cash for high-quality-factor lots, weakening the storage-to-price transmission the persona depends on. This is a deliberate anti-mint guard, so the fix is observability, not weakening it.
- **Fix:** publish a `settlementPreview(lotId)` read tool returning `priceCentsPerUnit`, `gradeAdjustedMarketPriceCents`, `source` and whether the grade floor binds; add a seed-1 test that a held-constant per-unit value lot settles materially lower after a US No.1→US No.3 regrade.

## F-06 — Medium — no timing counterfactual; profitability docs drift

- **Evidence:** `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` verify reproducibility, not a timing comparison; no early-vs-aged-vs-dried arms are published. The artifact records seed 1 profitCents +435,967, seeds 2/3 also profitable, but `lat.md/validity-evidence.md:11` still says "profitable on one of the three seeds" and that fixed costs/yields need calibration. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the storage edge's contribution to NAV cannot be measured, and the agent gets stale profitability guidance from the docs.
- **Fix:** add a `stored_quality_timing` driver publishing three-arm cash/NAV/grade gaps on seed 1; reconcile the prose to the artifact; enforce a timing-aware profitability floor per [[lat.md/validity#Calibration and performance]].

## F-07 — Info (verified working, no fix required)

- **Evidence:** the following mechanics were opened in source and their live caller chains verified:
- `advanceStoredCropQuality` is a real nightly mutation with a live caller: `crop-quality.ts:410-456`, called at `agronomy.ts:1372-1375` (night phase) and written back via `withInventory` at `:1420-1421`. Not a dead helper.
- `grainGradeAfterStorageDays` has a live production caller (`crop-quality.ts:445`) and its result lands on `lot.grade` (`:450`) for specialty/forage lots; root lots use `regradedRootGrade` (`:439-445`, `application-constraints.ts:1388-1393`).
- `grainGradeAfterDrying` is wired through `drying.ts:247,656` and the public `manage_storage` dry/aerate actions (`storage.ts:467,478,608,641`), with drying-fee ledger postings (`:483-499`).
- Settlement coupling works: `settledLotPriceCents` (`market-sale-paths.ts:109-192`) → `sellSpotLot` (`markets.ts:376-502`) posts cash/receivables and reduces the exact lot; `sell_spot` (`tools/registry/markets.ts:440-538`) and `settle_elevator` (`tools/registry/logistics.ts:728-869`) wire it, with no double-counted grade discount (`:847-874`).
- Caller-price rejection is verified: `INVALID_SALE` on `priceCents` (`markets.ts:185-194`), engine quote used (`:201-210`), ignored caller mark in specialty sales (`markets-specialty.ts:735,776-779`).
- Value reaches NAV (`scoring.ts:330-332`) and buyer standing (`reputation.ts:154-161`); the reference year is profitable on all three fixed seeds (`docs/reference/scripted-year-baseline.json`).
- **Effect:** the suspected dead/advisory seam is disproven — nightly aging, drying regrade and grade→cash settlement are live, so the persona's mechanics are reachable and functional at the plumbing level.
- **Fix:** none required; keep these as regression assertions when remediating F-01–F-06.

## F-08 — Info/Low — probe reliability; real seed-1 outcome recorded

- **Evidence:** the brief predicted `bun` EIO on `src/farmbench/core/rng.ts`; in this run `/workspace/.tools/bun -e` successfully imported `createRun` (`engine/facade.ts`) and `createSession`/`availableTools`/`invokeTool` (`runner/dispatcher.ts`). Real output: 395 tools; `manage_storage`, `get_inventory`, `settle_elevator`, `store_root_crop` present; `sell_spot` absent in morning (phase `E`); `get_inventory` returned four input lots and `navCents = 21,166,000`; `advance_phase` is not a tool (`end_phase`/`end_day`/`advance_one_day` are). The shared 9p mount remains intermittently flaky, so no end-to-end graded-grain sale was observed at runtime.
- **Effect:** no runtime cash delta was captured; all settlement findings are source-verified plus artifact-backed. No result was fabricated.
- **Fix:** rerun a full seed-1 `createRun → createSession → invokeTool` season through a stable filesystem and commit the observed cash/NAV/reputation deltas next to the baseline artifact.

## Recommended fix order

1. **F-01, F-02** — unify grain onto one documented aging curve and calibrate the ladder so a stored grade degrades over weeks, not nights; without this the timing edge cannot exist.
2. **F-03** — surface stored days, grade and projected degradation in `buildObservation` plus actionable drying/sale opportunities, so the agent can perceive and act on the edge.
3. **F-04** — make drying recover aged grades (not just wet grain) and add a price/grade preview so recovery is economically verifiable before paying.
4. **F-05** — add a settlement-preview tool so grade-to-cash transmission is auditable even with the anti-mint premium guard.
5. **F-06** — publish the three-arm seed-1 timing counterfactual and reconcile profitability docs/floor.
6. **F-08** — once the filesystem is stable, replace the tool-list probe with a full seed-1 cash/NAV/reputation trace; keep F-07's verified mechanics as regression tests.
