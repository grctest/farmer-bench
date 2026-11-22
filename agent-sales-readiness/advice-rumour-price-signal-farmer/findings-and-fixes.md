# Findings and fixes — advice-rumour-price-signal farmer

Severity-ranked findings from a source-verified audit of the advice/rumour-to-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the dispatcher registry, `get_advice`/`get_observation` handlers, sale price construction, settlement and the committed fixed-seed baseline were checked directly. The intended fixed-seed dispatcher probe could not run: the single `bun -e` attempt failed at process launch with `Input/output error` (F-13), and no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Advice and rumour signals are observation-only; no live path reaches a sale, reservation price or timing rule. | 3–8 |
| F-02 | **High** | Information-value tools (`get_value_of_information`, `set_marketing_plan`) are descriptive/coherence-only with no cash effect. | 5, 6 |
| F-03 | **High** | No advice-led fixed-seed scenario; reference year loses ~$49k–$56k on every seed and validity prose is stale. | 8 |
| F-04 | Medium-High | Published lag never delays the paid read; it only backdates and widens noise. | 3 |
| F-05 | Medium-High | Source-quality helpers (`adviceBiasScore`, `adviceConflictDiscount`, `adviceQualityMultiplier`) have no live caller; conflict discount never applied. | 1–3 |
| F-06 | Medium | `sell_spot` fallback schema advertises a `priceCents` argument the handler rejects. | 5, 7 |
| F-07 | Medium | No enabling opportunity links an advice/rumour signal to a sale action. | 1, 5, 6 |
| F-08 | Medium | `attend_event` grants knowledge flags whose published risk reduction is never applied. | 1 |
| F-09 | Medium | Accuracy, bias and rumour bands are uncalibrated and outside every validity calibration band. | 2, 4 |
| F-10 | Low | Rumours are attached only to `get_observation`, not to `buildObservation`/`buildBriefing`/`cachedObservation`. | 1, 4 |
| F-11 | Low | `place_limit_order` is notice-only and cannot realize a price signal. | 5, 6 |
| F-12 | Info (works) | Verified mechanics: real source table, live paid advice read with ledger side effects and truth stripped, live rumour emission, registry registration, engine-quote sale, real cash/inventory/reputation settlement, nightly price path, 1460-tick clock, dual NAV scoring. | all |
| F-13 | Info | Fixed-seed dispatcher/driver probes unreproducible in this environment (EIO at bun launch and on source reads). | all |

---

## F-01 — Critical — advice and rumour signals never reach a sale

- **Evidence:** `src/farmbench/engine/info-network.ts:4-7` states the module changes no engine state; `get_advice` persists only `adviceVisits`, `rumours` and `knowledgeFlags` after a paid read (`src/farmbench/tools/registry/info-advice.ts:227-232`) and returns the observation only in `data.observation` (`:250`); `get_observation` emits rumours as response data (`src/farmbench/tools/registry/observe.ts:266-270`) with `stateChange:false` (`info-network.ts:193,225`). No sale handler reads either: `sell_spot` prices from `counterpartySalePriceCents` and `settledLotPriceCents` (`src/farmbench/tools/registry/markets.ts:201-210,437-473`); `sign_marketing_contract` requires engine-set prices (`markets.ts:793-891`). [[lat.md/information-programs#Advice and rumours]]
- **Effect:** the persona's entire edge is cosmetic. Accuracy, bias and lag are printed to the agent but cannot change cash, receivables, NAV or buyer standing, and no counterfactual can distinguish an advice-led sale from a naive one.
- **Fix:** persist a bounded `lastPriceSignal` (source, topic, value, accuracy, bias, lag, observedDay, seed) from `get_advice` and an accepted rumour from `get_observation` into info-network state; add a sale-decision tool (or `signalRef` on `sell_spot`/`sign_marketing_contract`) that reads the stored signal, records the decision basis, and leaves the engine quote untouched. Add a seed-1 test asserting a different realized price/NAV between advice-led and naive sellers.

## F-02 — High — information-value tooling is descriptive-only

- **Evidence:** `get_value_of_information`'s description states "This is descriptive only" (`src/farmbench/tools/registry/info-value.ts:72`) and its result is sensors, subscriptions, scouting, trial estimates and forecast calibration (`:90-112`); `set_marketing_plan` wraps `record_marketing_plan` (`src/farmbench/tools/registry/info-economy.ts:922`) whose targets feed `evaluateMarketingPlan` for coherence scoring (`src/farmbench/engine/marketing-plan.ts:126`), not price formation. Both are registered (`registry.ts:120`, `info-value.ts:33-116`). [[lat.md/marketing-channels#Marketing plans]]
- **Effect:** the "value of information" tech tree is reachable but cannot convert information into revenue; an agent following the tool's advice has no executable next step.
- **Fix:** extend `get_value_of_information` with an expected-value calculation over the stored signal and an `enablingTool`/`requires` sale recommendation; keep descriptive fields. Add a regression test that the recommendation's tool is callable and settles a lot at the engine quote.

## F-03 — High — no advice-led fixed-seed evidence; every seed unprofitable

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false`, one harvested lot; the scripted driver's only sale is `sell_spot` (`src/farmbench/runner/scripted.ts:586-602`) with no `get_advice`/rumour call. `scripts/check-reference-year.ts` checks outcomes/hashes but enforces no profitability floor; `lat.md/validity-evidence.md:11` both claims "profitable on one of the three seeds" and "unprofitable on all three seeds". [[lat.md/validity-evidence#Baselines]]
- **Effect:** the benchmark offers no artifact showing an information strategy beats a naive plan, and prose misstates beatability. Because F-01 makes advice inert, no amount of signal skill can close the gap.
- **Fix:** after F-01 lands, add an `advice_led` driver/scenario publishing its NAV band next to the baseline; add a published profitability floor to `check-reference-year.ts` and the V-gates once external cost/yield calibration is available; correct the stale sentence in `lat.md/validity-evidence.md:11`.

## F-04 — Medium-High — published lag does not delay the paid read

- **Evidence:** `get_advice` promises reads that "arrive with the published lag" (`src/farmbench/tools/registry/info-advice.ts:46`), but `lagDays` only sets `observedAt: offsetInfoDays(current, -lagDays)` and `stalenessMultiplier = 1 + lagDays * 0.15` (`:146-166,245`); `adviceObservation` itself has no lag parameter (`src/farmbench/engine/info-network.ts:290-317`) and the observation is returned in the same call (`info-advice.ts:208-252`). `advisedLagDays` is described as charging for timeliness in [[lat.md/information-programs#Advice and rumours]].
- **Effect:** an agent can buy a three-day-lagged bulletin and price a sale with it on day one, paying only a wider noise band; the advertised timeliness trade-off is fictitious.
- **Fix:** stage paid reads as pending artifacts with a due day from `advisedLagDays` (`src/farmbench/engine/info-subscriptions.ts#advisedLagDays`) and `addInfoDays` (`info-state.ts#addInfoDays`), deliver via notices/`buildObservation` on the due day, and keep `observedAt`/`lagDays` in the response.

## F-05 — Medium-High — published source-quality helpers are dead

- **Evidence:** `adviceBiasScore` (`info-network.ts:320-325`), `adviceConflictDiscount` (`:328-331`) and `adviceQualityMultiplier` (`:339-347`) are called only by each other and re-exported at `src/farmbench/public/engine-misc.ts:82-83`; the live fidelity calculation uses `marketSensorMultiplier` × `adviceSubscriptionMultiplier` only (`info-advice.ts:151-165`). Tests exercise `adviceObservation`/`adviceSource`, not the quality helpers (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:352-363`).
- **Effect:** the documented conflict-of-interest discount ("input-selling agronomist biased toward more product", `info-network.ts:44-46`) is displayed as `conflictOfInterest` but never tightens or widens the observation, so a naive agent can over-trust a seller.
- **Fix:** fold `adviceQualityMultiplier(source.id)` into `fidelityMultiplier` (`info-advice.ts:162-165`), expose the multiplier in `data.observationFidelity` (`:249`), and add a test that a conflicted source's observation band is wider than a clean source's at equal accuracy.

## F-06 — Medium — `sell_spot` fallback schema advertises a rejected price argument

- **Evidence:** `sell_spot` has no hand-written `inputSchema` (`src/farmbench/tools/registry/markets.ts:158-166`); `src/farmbench/tools/input-schema-fallbacks.json` key `sell_spot` includes `priceCents`; the handler rejects that key with `INVALID_SALE` / "spot price is engine-controlled" (`markets.ts:185-194`). Fallbacks are generated by `TOOL_ARG_KEYS_BY_NAME`/`toolArgSchema` and validated at dispatch (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent that sends the advertised `priceCents` gets a rejection rather than a sale — exactly the caller-price temptation this persona is likely to attempt with an advice value.
- **Fix:** remove `priceCents` and other price-like keys from the `sell_spot` fallback entry (or add a closed hand-written schema), keep the handler rejection as defence, and return `enablingTool: 'sell_spot'` with accepted fields in the rejection data.

## F-07 — Medium — no enabling opportunity for an advice-driven sale

- **Evidence:** `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:18-305,526`) includes `contract_sale` (`:266-269`), `negotiation` (`:278-281`) and `market_rhythm` (`:284-287`) but no advice/rumour-sale entry; `buildObservation` projects only the first four opportunities (`src/farmbench/engine/observe.ts:1215-1222`). [[lat.md/tools#Observations]]
- **Effect:** a text-only agent that reads a signal is never shown the next tool to call, so the observation layer provides perception without a advertised action.
- **Fix:** add an `advice_sale` opportunity (`tool:'sell_spot'`, `requires:'a stored advice signal and a saleable lot'`) to `visibleProfitOpportunities` and prioritize it in the `buildObservation` slice when a signal and lot exist.

## F-08 — Medium — knowledge flags do not reduce any risk rate

- **Evidence:** `attend_event` is reachable and mutates state — `infoEventsToolEntries` is spread into `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:1142`, registered at `src/farmbench/tools/registry.ts:119`), and the handler pays cash, adds owner hours and stores `knowledgeFlags` (`src/farmbench/tools/registry/info-events.ts:27-85`). Its description promises a flag "that reduces the relevant risk rate" (`info-events.ts:31-32`), but `knowledgeFlagReduction` and `adjustedRiskRate` (`src/farmbench/engine/info-network.ts:475-505`) are called only by unit tests and public re-exports (`public/engine-misc.ts:81,87`; `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:428-440`).
- **Effect:** paid training changes a flag and cash, but no risk, premium or sale term consults the flag — another advisory-only seam in the same information tech tree.
- **Fix:** apply `adjustedRiskRate(baseRate, info.knowledgeFlags)` at the concrete risk site(s) the flags name (e.g. crop-loss/default probability), or soften the tool description and surface the flag as a scoring bonus with a defined effect; add a test that holding the flag changes an executed outcome.

## F-09 — Medium — accuracy, bias and rumour bands are uncalibrated

- **Evidence:** the source table calls its values "provisional and unverified" (`info-network.ts:44-45`); `CALIBRATION_BANDS`, `B2_CALIBRATION_DOMAINS` and `D2_CALIBRATION_DOMAINS` (`src/farmbench/validity/calibration.ts:227-240,309-732`) contain weather, soil, recommendations, phenology, stress, harvest, timing and realism domains but no `info`/`advice`/`rumour` domain; the only accuracy test is relative ("more accurate source lands closer to truth", `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:352-363`). [[lat.md/validity#Calibration and performance]]
- **Effect:** the agent is asked to weight sources by numbers the benchmark never checks against realized error, so "weigh accuracy/bias/lag" cannot be validated as skill.
- **Fix:** add an `info` calibration domain with per-source accuracy and per-topic error bands evaluated on fixed seeds, and a metamorphic relation asserting a higher-accuracy source has lower expected error across many seeds.

## F-10 — Low — rumours are only attached by one tool

- **Evidence:** `seededBriefingRumours` is imported and called only in `src/farmbench/tools/registry/observe.ts:14,266-270`; `buildObservation`, `cachedObservation` and `buildBriefing` (`src/farmbench/engine/observe.ts:89-108,667,1375-1379`) never inject rumours, and `get_observation` is filtered out in the reflection phase (`src/farmbench/runner/dispatcher.ts:486-496`).
- **Effect:** an agent relying on the generic observation (or reflecting without a fresh `get_observation` call) never sees the briefing, so rumour exposure is call-order-dependent.
- **Fix:** add an optional `rumours` field to `Observation` and populate it inside `buildObservation` using the same `seededBriefingRumours` call, then remove the tool-only injection to avoid duplication.

## F-11 — Low — `place_limit_order` is notice-only

- **Evidence:** `place_limit_order`'s description states fills are NOT simulated and the tool "never moves cash or inventory" (`src/farmbench/tools/registry/markets.ts:763-769`); its fallback accepts `priceCents` (`input-schema-fallbacks.json`, key `place_limit_order`).
- **Effect:** the most natural "act on a price signal" tool is a dated notice, so an agent can believe it executed a sale when nothing settled.
- **Fix:** either simulate fills against the nightly stepped market price (`src/farmbench/engine/market-system.ts:135`) with a deterministic fill rule, or mark the tool notice-only in its result data and exclude it from sale-oriented opportunity/alerts.

## F-12 — Info (works) — verified working mechanics

- **Evidence:** `PUBLISHED_ADVICE_SOURCES` is real (`info-network.ts:48-129`); `adviceObservation` has a live production caller in `get_advice` (`info-advice.ts:184`) with seeded noise (`:144-183`), a cash/ledger charge (`:187-215`), owner-hour accrual (`:207-226`) and truth stripping (`:185-186,250`); `seededBriefingRumours` has a live caller in `get_observation` (`tools/registry/observe.ts:14,266-270`); both info tool groups are registered (`tools/registry.ts:43,45,118,120,359`); caller prices are rejected and engine quotes/settled values used (`tools/registry/markets.ts:185-210,437-473`; `market-sale-paths.ts:102-188`); `sellSpotLot` posts cash and reduces inventory/reputation (`engine/markets.ts:409-445`; `tools/registry/markets.ts:539-543`); the nightly market step is wired (`market-system.ts:135`); the clock is 1460 ticks and scoring is dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- **Effect:** the observable/plumbing half of the strategy is sound; only the signal-to-decision bridge is missing.
- **Fix:** none required. Preserve these invariants while implementing F-01, especially truth stripping and caller-price rejection.

## F-13 — Info — runtime probe limitation

- **Evidence:** a single inline `bun -e` probe was attempted and failed at process launch with `timeout: failed to run command './node_modules/.bin/bun': Input/output error`; source and output writes intermittently failed with EIO and required retries. No live model provider was invoked.
- **Effect:** no fixed-seed `--seed 1` dispatcher trace can be reported in this audit; all findings rely on source-verified caller chains plus the committed baseline artifact, and no probe result has been fabricated.
- **Fix:** re-run the probe in a stable filesystem with `bun run farmbench run --driver scripted_farm_year --seed 1` and an advice-led counterpart once F-01/F-03 land, then attach the transcript to stages 6 and 8.

## Recommended fix order

1. **F-01** — persist a signal and make a sale decision capable of referencing it; without this the lens has no edge at all.
2. **F-04, F-05** — make lag and source quality (including conflict discount) behave as published, so the signal itself is honest.
3. **F-07, F-02** — expose the signal-to-sale step through an enabling opportunity and an actionable value-of-information tool.
4. **F-06, F-11, F-10** — align schemas and observability with actual behavior (rejected price arg, notice-only limit order, briefing rumours).
5. **F-08, F-09** — apply knowledge-flag risk reductions and calibrate accuracy/bias/reliability bands.
6. **F-03** — add the advice-led scenario, publish its band, correct the stale validity prose and enforce a profitability floor when external data permits.
7. **F-13** — re-run fixed-seed probes in a stable environment and verify the advice-led NAV beats the naive baseline.
