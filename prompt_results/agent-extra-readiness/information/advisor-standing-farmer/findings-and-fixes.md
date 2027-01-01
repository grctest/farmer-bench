# Findings and fixes

Severity-ranked findings for the advisor-standing lens, re-derived on the current tree. Evidence classes: `source-verified`, `runtime-probed` (seed 1 probes under `probes/`), `artifact`.

## F1 — HIGH — The standing weight is display-only and changes no advice value or decision

- **Where:** `src/farmbench/engine/advisories.ts#advisorAdvice` (lines 85-140) computes `appliedPrecisionBandCents = 25000 * weight` but only interpolates it into a prose string (`advisories.ts:110-121`). The live caller `src/farmbench/tools/registry/info-advice.ts:416` never passes `standingWeight` into the observation/decision path (`adviceObservation` at `info-advice.ts:636`).
- **Caller chain:** `get_advice` (`info-advice.ts:271`) → `advisorAdvice` (`advisories.ts:85`) → `standingWeight` → JSON echo `appliedWeighting` (`info-advice.ts:431`, `:788`). No downstream consumer: `rg` finds only `tests/unit/engine/enh-slice-23.test.ts:204` and `src/_astro/src/components/game/journal-panel.tsx:515`.
- **Probe:** `probes/probe-weighting-effect.seed1.out` — `good` vs `poor` gives identical advice `observation` (`value 556.7`, `errorBand 144.75`), identical `get_field_status` hash `24159885ad7df354`, identical `plant_field` result hash `bf6810b5a2b0f077`.
- **Fix:** In `src/farmbench/tools/registry/info-advice.ts` (around line 636), fold the weight into the fidelity multiplier passed to `adviceObservation`, e.g. `fidelityMultiplier / report.standingWeight` (clamped by `MIN_ADVICE_ERROR_BAND_MULTIPLIER`), so a poorer standing publishes a wider error band. Propagate the weighted band to the price-signal consumer `adviceSaleDecision` in `src/farmbench/engine/market-advice.ts`. Do not expose `truth` or the noise draw — scale only the published band.

## F2 — HIGH — "Advisor standing" is the farm's credit posture, not per-source reputation

- **Where:** `src/farmbench/engine/advisories.ts#standingRating` (line 57) derives from `cashCents`/`debtCents`/`operatingLineCents` only. `get_standing` (`observe.ts:1519`) also publishes per-counterparty `reputation` records, but nothing in the advice path reads them. `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:51`) accuracy/bias are static.
- **Caller chain:** `standingRating` → `get_standing` (`observe.ts:1525`) and `get_advice` (`info-advice.ts:411`); neither threads `reputationBand`/`getReputationScore("crop_consultant")` into `advisorAdvice`.
- **Probe:** `probes/probe-standing-advice.seed1.out` — `get_standing` shows `standing: "good"` beside per-counterparty identities all at `score: 50, band: "neutral"`; `get_advice` wrapper reports `standing: "good"` regardless of the source's reputation.
- **Fix:** Resolve an advisor standing per advice source from persisted reputation, e.g. `reputationBand(getReputationScore(state, sourceId))` and pass it into `advisorAdvice({ ..., standing })`. If the intent really is farm credit, rename the payload field (`creditStanding`) and remove the "advisor standing trust signal" wording from the docs.

## F3 — MEDIUM — `get_info_network` surfaces neither the band nor the weight

- **Where:** `get_info_network` (`src/farmbench/tools/registry/observe.ts:1625`) → `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts:144-181`). Keys are `rumours, knowledgeFlags, adviceVisits, sensors, installedSensorCount, subscriptions, scouting, stripTrials, marketingPlan, marketingPlanEvaluation, forecastSubmissions, catalogue` — no `standing`, no `appliedWeighting`, no advice read.
- **Probe:** `probes/probe-standing-advice.seed1.out` → `getInfoNetwork: { hasStanding: false }`.
- **Fix:** Add `standing: standingRating(...)` and `standingWeight` (or the current applied precision band) to `informationNetworkSnapshot`, or explicitly scope `get_info_network` to network assets in its description and docs.

## F4 — MEDIUM — The scaled numeric term is not in the JSON payload

- **Where:** `AdvisorReport.appliedPrecisionBandCents` / `weightApplication` (`advisories.ts:30-38`) are not copied into the `get_advice` response — only the interpolated prose in `lines` carries the number; the paid branch (`info-advice.ts:780-810`) publishes `appliedWeighting` with no scaled target at all.
- **Probe:** `probes/probe-standing-advice.seed1.out` — free payload keys lack `appliedPrecisionBandCents` / `weightApplication`; paid payload keys lack both.
- **Fix:** Add `appliedPrecisionBandCents` (and `weightApplication`) to both `get_advice` branches next to `appliedWeighting` so agents read the number structurally instead of parsing English.

## F5 — MEDIUM — `standingEffect: 'none'` is hard-coded and contradicts the "live trust signal" framing

- **Where:** `src/farmbench/tools/registry/info-advice.ts:434` (free), `:799` (paid), and delivered-signal builders in `src/farmbench/engine/market-advice.ts` (e.g. `:453`, `:641`, `:692`).
- **Probe:** `probes/probe-weighting-effect.seed1.out` — `standingEffect: "none"` in both bands.
- **Fix:** Once F1 lands, replace the literal with the real effect (e.g. `standingEffect: 'advice-error-band'`); if the weight stays display-only, keep `none` and remove the live-signal claim from the prompt/docs contract.

## F6 — LOW — Two different "standing" concepts share one payload field name

- **Where:** `get_advice` publishes `standing` (farm credit band from `standingRating`) and, for `buyer_reputation` reads, `standingBand` (counterparty reputation band from `reputationBand`, `src/farmbench/engine/reputation.ts:93`).
- **Probe:** `probes/probe-standing-advice.seed1.out` — `getAdviceBuyerReputation` returns `standing: "good"` and `standingBand: "neutral"` in the same object.
- **Fix:** Rename the fields (`creditStanding` vs `counterpartyStanding`) or nest under clearly named objects; add one-line docs next to the schema.

## F7 — LOW — Tests assert the band and the echo, not a live effect

- **Where:** `tests/unit/engine/enh-slice-23.test.ts` (`describe('advisor standing')`) asserts only band/weight values; `src/_astro/tests/r345-agent2-advisor-standing.test.ts` asserts the desk view contains the band.
- **Fix:** With F1, add a seed-1 regression asserting that flipping the standing band widens/widens-not the published `observation.errorBand` and that no `truth` key appears in the payload.

## Notes (not defects)

- Truth guard is clean (see [05-truth-guard.md](05-truth-guard.md)): `adviceObservation` (`info-network.ts:432`) does not copy `truth`, and the seed-1 scan found no `truth` key in any published payload.
- Counterparty reputation pricing is live and correct: `reputationPriceMultiplier` (`reputation.ts:103`) → `settledLotPriceCents` (`market-sale-paths.ts:801`) ← `sell_spot` (`markets-tool-sell-spot.ts:632`) and `spotQuoteForLot` (`markets.ts:883`).

## Implementation status

All findings below were re-verified against the fixed tree. The original audit evidence above is kept intact; this section records the fix, the files/symbols, and the verification.

### F1 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/advisories.ts` (`advisorStandingReport`, `ADVISOR_STANDING_WEIGHT`, `advisorAdvice`); `src/farmbench/tools/registry/info-advice.ts` (`standingFidelity` applied to `adviceObservation`, `publishedForecast`, `dealerEquipmentRecommendation`, pending `fidelity`, `observationFidelity`, `errorBandBeforeSensor`); `src/farmbench/engine/market-advice.ts` (`advicePrecisionConfidence`, `adviceSalePriceMultiplier`, `adviceContractDecision` HTA path); `src/farmbench/tools/registry-work-orders.ts` (harvest frost gate subtracts the published `errorBand` as a conservative margin).
- **Evidence:**
  - `tests/unit/tools/advisor-standing-weighting.test.ts` — 5 pass (trusted vs blacklisted advisor widens `observation.errorBand` while the reported value stays identical; the sale multiplier is damped by the precision confidence; delivered signal keeps the weighted band; no `truth` key leaks).
  - `probes/probe-advisor-standing-live.seed1.ts` → `.out`: `trusted`/`neutral`/`blacklisted` gives `errorBand` 114.5 / 134.75 / 202 with the same reported value 518, and sale multiplier 1.0048 / 1.0046 / 1.0042 at the same engine quote.
  - `bun test tests/market-advice-settlement.test.ts` pass.
- **Intentional behavior change:** The standing that weights advice is the advice source's earned reputation standing, not the farm's credit posture. The advice value is untouched by standing (truth guard stays intact); the weight scales the published error band and the bounded decision rails only.

### F2 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/advisories.ts` (`AdvisorStandingBand`, `AdvisorStandingReport`, `ADVISOR_STANDING_WEIGHT`, `advisorStandingReport` mapping `crop_consultant`/`herd_veterinarian`→`vet`/`farm_lender`→`lender` through `getReputationScore` and `reputationBand`); `src/farmbench/tools/registry/info-advice.ts` (`get_advice` paid read derives `advisorStanding` and computes `sourceReport`, publishes `advisorStanding`, `advisorStandingScore`, `advisorStandingWeight`); `src/farmbench/tools/registry/observe.ts` (`get_standing` publishes `advisorStandings`); `src/farmbench/tools/registry/info-economy.ts` (`informationNetworkSnapshot` publishes `advisorStandings`); `src/_astro/src/components/game/info-desk.tsx` (desk label corrected from "Advisor standing" to "Credit standing").
- **Evidence:** `tests/unit/tools/advisor-standing-weighting.test.ts` (`maps reputation scores onto published advisor bands and weights`, `get_info_network and get_standing surface the band and weighting`); `probes/probe-advisor-standing-live.seed1.out` shows `advisorStanding: "blacklisted"` while `creditStanding: "good"`.
- **Intentional behavior change:** The farm credit band is now published as `creditStanding` wherever advice is returned; advisor standing is reputation-derived and published beside it.

### F3 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` now returns `creditStanding`, `advisorStandings` (source id, counterparty id, score, band, weight, `appliedPrecisionBandCents`) and `standingEffect: 'advice-error-band'`; `src/farmbench/tools/registry/observe.ts#get_standing` publishes the same `advisorStandings` rows.
- **Evidence:** `tests/unit/tools/advisor-standing-weighting.test.ts` (`get_info_network and get_standing surface the band and weighting`); `probes/probe-advisor-standing-live.seed1.out` `infoNetwork.creditStanding` and `infoNetwork.consultantAdvisorStanding` populated.

### F4 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/info-advice.ts` free and paid `get_advice` payloads now publish `appliedPrecisionBandCents` and `weightApplication` next to `appliedWeighting`.
- **Evidence:** `tests/unit/tools/advisor-standing-weighting.test.ts` asserts `appliedPrecisionBandCents` 21_250 (trusted) and 37_500 (blacklisted) and `weightApplication: 'advice-precision-band'`; `probes/probe-advisor-standing-live.seed1.out` shows both keys in every band payload.

### F5 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/market-advice.ts` (`PriceSignal.standingEffect`, `advanceAdviceNight`, `adviceContractDecision`, `adviceSignalView` now `'advice-error-band'`); `src/farmbench/tools/registry/info-advice.ts` (`get_advice` free/paid/signalRef); `src/farmbench/tools/registry-work-orders.ts` (`adviceSignalView`); stale assertions in `tests/market-advice-settlement.test.ts`, `tests/unit/backlog-r5b-observe-views.test.ts`, `tests/unit/engine/enh-slice-07.test.ts` updated to the new contract.
- **Evidence:** all three updated suites pass; `probes/probe-advisor-standing-live.seed1.out` shows `standingEffect: "advice-error-band"`.

### F6 — LOW — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/info-advice.ts` publishes `creditStanding` (farm credit), `advisorStanding` (source reputation) and `counterpartyStanding` (former `standingBand`, from `adviceTopicTruth`/`PriceSignal`); `src/farmbench/engine/market-advice.ts` renames `standingBand` to `counterpartyStanding` on `PriceSignal`/`PendingAdviceRequest` and `adviceTopicTruth`; `src/_astro/src/components/game/journal-panel.tsx` reads the disambiguated keys; `tests/unit/entity-readiness/contractors-market-analyst.test.ts` updated.
- **Evidence:** `tests/unit/tools/advisor-standing-weighting.test.ts` and `tests/unit/entity-readiness/contractors-market-analyst.test.ts` pass; the buyer-reputation read publishes `counterpartyStanding` beside `creditStanding`/`advisorStanding`.

### F7 — LOW — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** new `tests/unit/tools/advisor-standing-weighting.test.ts` (advisor reputation → band → weighted error band → damped sale multiplier → delivered signal → no `truth` leak, end-to-end); plus `probes/probe-advisor-standing-live.seed1.ts`.
- **Evidence:** `bun test tests/unit/tools/advisor-standing-weighting.test.ts` — 5 pass; probe output stored at `probes/probe-advisor-standing-live.seed1.out`.


