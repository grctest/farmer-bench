# Findings and fixes — advice-rumour-price-signal farmer

Original v2 re-derivation from current source. Every section-4 symbol was opened and its callers traced (with retries around intermittent 9p EIO). The intended `--seed 1` dispatcher/driver probe could not run: all available bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths; direct source reads intermittently raised EIO and were retried. No live model provider was invoked; profit evidence rests on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage docs in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Advice and rumour signals never reach a sale, reservation price or timing rule. | 6, 8 |
| F-02 | High | Information-value tooling remains descriptive/coherence-only; no executable sale step. | 5 |
| F-03 | Medium-High | Published lag only backdates/widens noise; no delayed delivery of paid reads. | 3 |
| F-04 | Medium-High | No signal in `Observation`, no enabling opportunity, rumours tool-only. | 1, 4 |
| F-05 | Medium | Knowledge flags now tighten advice noise but still change no risk rate or sale outcome. | 3, 8 |
| F-06 | Medium | Accuracy/bias/reliability bands uncalibrated and outside every calibration band. | 2, 8 |
| F-07 | Medium | Fallback schema advertises `priceCents` that `sell_spot` rejects. | 7 |
| F-08 | Info (works) | Real source table, cash-charged truth-stripped advice, live source-quality fidelity, seeded rumours, registered tools, engine-quote settlement. | all |
| F-09 | Info | Fixed-seed runtime probe unreproducible under intermittent EIO; no runtime result fabricated. | all |

---

## F-01 — Critical — signals never reach a sale

- **Evidence:** `get_advice` persists only `adviceVisits`, existing `rumours` and `knowledgeFlags` (`src/farmbench/tools/registry/info-advice.ts:205-252`); retry-verified scans find no `lastPriceSignal` and no sale handler reading advice/rumour state. `sell_spot` prices from `counterpartySalePriceCents` and `settledLotPriceCents` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-160`, `src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/information-programs#Advice and rumours]]
- **Effect:** accuracy, bias and lag are printed to the agent but cannot change cash, receivables, NAV or standing; the persona's entire edge is cosmetic.
- **Fix:** persist a bounded `lastPriceSignal` from `get_advice` and accepted rumours from `get_observation`; add a `signalRef`-aware sale action that records the decision basis in the ledger memo while leaving the engine quote untouched; add a seed-1 advice-led vs naive NAV test.

## F-02 — High — information-value tools are descriptive-only

- **Evidence:** `get_value_of_information` self-describes "This is descriptive only" (`src/farmbench/tools/registry/info-value.ts:68-73`) and returns sensors/subscriptions/scouting/trials/calibration (`:91-119`); `set_marketing_plan` wraps coherence scoring (`info-value.ts:56-63`, `src/farmbench/engine/marketing-plan.ts:224`). Both groups are registered (`src/farmbench/tools/registry.ts:122,124`). [[lat.md/marketing-channels#Marketing plans]]
- **Effect:** the value-of-information tech tree is reachable but offers no executable next step for an agent holding a signal.
- **Fix:** add an expected-value calculation and `enablingTool`/`requires` sale recommendation over the stored signal; keep descriptive fields and regression-test that the recommended tool settles a lot at the engine quote.

## F-03 — Medium-High — published lag does not delay the read

- **Evidence:** `lagDays` sets `observedAt: offsetInfoDays(current, -lagDays)` and `stalenessMultiplier = 1 + lagDays * 0.15` (`src/farmbench/tools/registry/info-advice.ts:157,186,263`); `adviceObservation` takes no lag parameter (`src/farmbench/engine/info-network.ts:297-302`). The observation is returned in the same call (`:254-271`).
- **Effect:** a 3-day-lagged bulletin can price a sale on day one for only a wider noise band; the advertised timeliness trade-off is fictitious.
- **Fix:** stage paid reads as pending artifacts with a due day from `advisedLagDays`/`addInfoDays` and deliver via notices/`buildObservation` on the due day. [[lat.md/information-programs#Information dating]]

## F-04 — Medium-High — perception and enabling gaps

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no advice/rumour field; `seededBriefingRumours` has one production caller (`src/farmbench/tools/registry/observe.ts:275`); `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:18-365`) has no advice-sale entry. [[lat.md/tools#Observations]]
- **Effect:** exposure is call-order-dependent, and a text-only agent is never shown the action that would use a signal.
- **Fix:** add an `informationSignals` slice plus `rumours` inside `buildObservation`, and an `advice_sale` opportunity with `tool:'sell_spot'`.

## F-05 — Medium — knowledge flags affect noise, not outcomes

- **Evidence:** `adjustedRiskRate` is now live in the advice fidelity multiplier (`src/farmbench/tools/registry/info-advice.ts:183`; `src/farmbench/engine/info-network.ts:505-516`) — a real improvement over v1 — but the reduced rate multiplies *observation noise*, not a risk/premium/sale term; no sale path consults `info.knowledgeFlags`.
- **Effect:** paid training changes the advice number but, with F-01 open, still cannot change an executed sale.
- **Fix:** once a signal-to-sale path exists, apply `adjustedRiskRate` at the decision site it names (e.g. reservation-price band) and assert a flag changes an executed outcome.

## F-06 — Medium — bands uncalibrated

- **Evidence:** sources are labelled "provisional and unverified" (`src/farmbench/engine/info-network.ts:41-46`); `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:309-732`) has no info/advice/rumour domain; the only accuracy check is relative ("more accurate source lands closer to truth") in `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts`.
- **Effect:** "weigh accuracy/bias/lag" cannot be validated as skill.
- **Fix:** add per-source accuracy/bias and per-tag truth-rate bands plus a metamorphic relation across fixed seeds. [[lat.md/validity#Calibration and performance]]

## F-07 — Medium — schema advertises a rejected price

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` key `tools.sell_spot` lists `priceCents`; the handler rejects it (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`); shared keys merged into every schema (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the exact "sell at my advice price" attempt this persona is likely to make is rejected by a tool whose schema advertised it.
- **Fix:** regenerate the JSON, keep the handler rejection, and return accepted arguments in the rejection payload.

## F-08 — Info (verified working, no fix required)

- `PUBLISHED_ADVICE_SOURCES` is real and strictly looked up (`src/farmbench/engine/info-network.ts:48-129,132-140`); `adviceObservation` has a live cash-charged caller with seeded noise and truth stripping (`tools/registry/info-advice.ts:143,187-224,254-271`; `info-network.ts:265-328`).
- Source quality helpers are live (`info-network.ts:331-358` → `info-advice.ts:143`); knowledge flags tighten fidelity (`info-advice.ts:183`).
- `RUMOUR_RELIABILITY` and seeded rumours are applied and emitted on a live tool (`info-network.ts:161-178,249-263`; `tools/registry/observe.ts:264-280`).
- Both tool groups are registered (`tools/registry.ts:122,124`); caller prices are rejected and engine quotes/settled values used (`markets-tool-sell-spot.ts:132-160`, `market-sale-paths.ts:101-153`); 1460-tick clock and dual-basis scoring are in place.
- **Effect:** the observable/plumbing half of the strategy is sound; only the signal-to-decision bridge is missing.
- **Fix:** none; preserve these paths (especially truth stripping) when implementing F-01.

## F-09 — Info — fixed-seed probe unavailable

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `EIO reading ".../src/farmbench/cli/commands/smoke.ts"`; all retries failed with `Input/output error` or missing binaries. Several source reads raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked.
- **Effect:** no fresh `--seed 1` trace can be reported; findings rely on source caller chains and the committed baseline, and no probe result was fabricated.
- **Fix:** re-run a fixed-seed dispatcher probe and an advice-led counterpart in a stable environment and attach the transcript to Stages 6 and 8.

## Resolved since v1

- **Source-quality helpers dead (v1 F-05): fixed.** `adviceQualityMultiplier` (which calls `adviceBiasScore` and `adviceConflictDiscount`) is folded into the live fidelity multiplier at `src/farmbench/tools/registry/info-advice.ts:143`; definitions at `src/farmbench/engine/info-network.ts:331-358`.
- **Knowledge flags changed no risk (v1 F-08): partly fixed.** `adjustedRiskRate` is now called at `src/farmbench/tools/registry/info-advice.ts:183`, though it currently tightens advice noise rather than an executed risk/sale (residual F-05).
- **Published accuracy/bias now reach the observation (v1 F-12 context): strengthened.** `info-advice.ts:143,176-185` applies source quality, subscription and sensor multipliers to the actual noise draw.
- **All reference seeds unprofitable (v1 F-03): fixed.** `docs/reference/scripted-year-baseline.json:16-44` shows seeds 2–3 profitable with bidirectionally checked flags.

## Recommended fix order

1. **F-01** — persist a signal and make a sale decision able to reference it; without this the lens has no edge.
2. **F-04, F-02** — expose signals/opportunities through observation and give the value-of-information tool an executable recommendation.
3. **F-03** — make lag actually delay delivery so the published trade-off is real.
4. **F-05, F-06** — apply knowledge flags at a decision site and calibrate the accuracy/reliability bands.
5. **F-07** — align schemas with handler behavior.
6. **F-09** — re-run fixed-seed probes and verify an advice-led NAV beats the naive baseline.
