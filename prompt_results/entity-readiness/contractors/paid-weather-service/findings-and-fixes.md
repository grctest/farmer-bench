# Findings and fixes - `paid_weather_service`

Fixed audit parameters: seed `farmbench-audit-paid-weather-service-01`, ruleset `standard`, opening `buildStartingState(catalog)` default home-place farm, horizon 365 days / 1,460 ticks. No runtime probe was performed: `bun test`, the full check chain, a live model provider and a dispatcher probe were forbidden. Every finding is **source-verified** from the current tree; committed artifacts are dated evidence only. Prior ids **PW-01/PW-02** are historical leads and their status is recorded in [verification.md](verification.md#resolved-since-prior-audit), not re-reported as open.

Counts: **Critical 0 · High 4 · Medium 4 · Low 3 = 11.**

---

## High

### PW-H1 - The frost decision variable is the raw forecast point, so the fidelity chain never changes a harvest decision

- **Evidence:** `weatherAdviceGround` sets `minTempC = forecast.point.tMinC` from `forecastWeatherWithConfidence` before any advice bias/noise/fidelity is applied (`src/farmbench/tools/registry/info-advice.ts:128-140`), and writes that same raw number into the persisted `AdviceRead.minTempC` (`:623-625`). The chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate` is applied only to `adviceObservation(...).value` and `publishedForecast(...)` (`:560-608`). The live harvest gate reads `activeAdviceReads(...).find(read => ... frostHarvestGate({forecastMinC: read.minTempC}).gated)` (`src/farmbench/tools/registry-work-orders.ts:1075-1106`). Therefore a low-fidelity and a high-fidelity read with the same raw forecast produce the same `FROST_RISK` verdict; accuracy/bias/fidelity only change what the agent sees.
- **Consequence:** The advertised value proposition "better accuracy/bias and a fidelity-scaled forecast change whether you harvest" is false for frost. A subscriber who pays for sensor/subscription upgrades gets a tighter displayed band but no different work decision. Because the engine's own `harvest_field` frost gate already uses authoritative seeded weather (`src/farmbench/tools/registry-work-order-harvest.ts:512-570`), the paid gate can additionally block a benign harvest on a noisy downside draw — a negative-value false positive.
- **Fix:** Make the work-order frost gate consume the same fidelity-scaled, delivered decision signal that storm uses: in `info-advice.ts`, derive `read.minTempC` from `adviceObservation(...).value` (or from the delivered signal's `observation.value`) and resolve frost through `adviceSaleDecision(state, signalRef, ...)` in `registry-work-orders.ts#createOperationWorkOrder` instead of scanning `activeAdviceReads`. Keep `frostHarvestGate` as the single verdict authority and persist the decision value once so the gate and observation cannot disagree.
- **Positive regression:** At a fixed seed/day, a low-fidelity paid frost read and a high-fidelity paid frost read produce different `FROST_RISK` verdicts when the fidelity-scaled value crosses the crop hardiness threshold; the observation shown to the agent equals the value the gate used.
- **Negative regression:** Two reads with identical fidelity produce identical verdicts; a stale paid frost read never blocks harvest; a free-source weather read never triggers the paid gate.

### PW-H2 - `heat` and `cold` are advertised as decision-usable work-window signals but never gate work

- **Evidence:** The `get_advice` description states "paid weather reads stage a decision-usable storm/heat/frost signal consumed by the work-order gate" (`src/farmbench/tools/registry/info-advice.ts:273`). In the work-order gate, `weatherSignal` is selected only for `topic === 'storm' || topic === 'heat'` (`src/farmbench/tools/registry-work-orders.ts:1008-1013`); heat is published only through `adviceSignalView` with `advisoryOnly: weatherSignal.topic === 'heat'` and a `heatRisk` boolean at 32 °C (`:1014-1040`), and no work-order code refuses on heat. `cold` is a published `WEATHER_ADVICE_TOPICS` member (`info-advice.ts:74-86`) but is absent from `weatherSignal` and has no gate or published cold index. `ADVICE_HEAT_TRIGGER_C = 32` is module-private (`info-advice.ts:88`).
- **Consequence:** An agent that buys heat or cold advice to gate spray/harvest gets only a label. A heat wave or cold snap cannot stop a work order, so the paid signal cannot prevent the loss the description implies.
- **Fix:** Either implement the promised gates (in `createOperationWorkOrder`, refuse `spray`/`harvest` on `weatherSignal.topic === 'heat' && observation.value >= ADVICE_HEAT_TRIGGER_C` and on a published cold threshold, with `enablingTool: 'get_advice'` and specific codes such as `HEAT_WINDOW`/`COLD_WINDOW`), or narrow the description and `supported` list to the topics that really gate (`storm`, `frost`) and export `ADVICE_HEAT_TRIGGER_C` if heat remains advisory.
- **Positive regression:** A delivered heat signal at 33 °C blocks a spray/harvest work order with a named code and enabling tool; a cold signal below the threshold blocks a tender-crop harvest.
- **Negative regression:** A heat signal at 30 °C and any `cold` signal do not block when the advisory-only branch is kept; free sources never produce a gating heat/cold signal.

### PW-H3 - The storm work-order gate thresholds a noise-perturbed scalar, so a true storm paid read often fails to warn

- **Evidence:** `weatherAdviceGround` storm truth is exactly 0 or 1 from `workWindowGate` (`src/farmbench/tools/registry/info-advice.ts:110-121`). `makePendingAdviceRequest` stores `groundedValue: weather.truth` (`:666-680`), and `advanceAdviceNight` re-observes it with `adviceObservation` (`src/farmbench/engine/market-advice.ts:381-386`). With `spread = 1 - 0.82 = 0.18` and `bias = 0.01`, a true storm yields `value = 1.01 + noise × 0.18` (`src/farmbench/engine/info-network.ts:442-446`), where `noise = (uniform×2-1) × fidelity` and an un-mitigated subscriber's fidelity is `adviceQualityMultiplier('paid_weather_service') = 0.81`. The gate requires `observation.value >= 1` (`src/farmbench/tools/registry-work-orders.ts:1041-1057`). The rounded value drops below 1 whenever `(uniform×2-1) < -0.01/0.1458 ≈ -0.069`, roughly 47% of the uniform range.
- **Consequence:** A subscriber who correctly supplies the delivered storm `signalRef` still gets no `LIGHTNING_WINDOW` block for an actual storm on nearly half of noise draws. The paid signal is materially misleading about storm risk, and the only backstop is the independent cached work-window gate, which need not be enabled in every run.
- **Fix:** Do not threshold a noisy continuous observation for a binary event. In `weatherAdviceGround`, include `storm: boolean` in `topicData`; in `makePendingAdviceRequest`/`advanceAdviceNight`, persist the categorical ground truth on the delivered signal (e.g. `groundedValue` already holds it) and have `createOperationWorkOrder` gate on that persisted truth (or on a rounded `Math.round(observation.value)`) rather than `>= 1`. Keep the noisy `observation.value` for disclosure only.
- **Positive regression:** On a seeded lightning day, a fresh paid storm signal always produces `LIGHTNING_WINDOW` with `enablingTool: get_advice` regardless of the noise draw.
- **Negative regression:** On a non-lightning day the gate never fires; a stale storm signal returns `STALE_ADVICE` and blocks nothing; the free cached work-window gate remains authoritative.

### PW-H4 - The 2,000¢ paid service is dominated by free substitutes, so its economic value is unproven

- **Evidence:** `get_weather_forecast` is a free `phase: '*'` read returning 7-day point forecasts with coarse bands; the 18,000¢ subscription only unlocks the detailed 80% band (`src/farmbench/tools/registry/observe.ts:497-589`). `harvest_field` gates frost from seeded weather at no cost and ignores caller forecasts (`src/farmbench/tools/registry-work-order-harvest.ts:506-570`). `workWindowGateForOrder` blocks lightning/smoke/trafficability without advice (`src/farmbench/tools/registry-work-orders.ts:1058-1074`). `weatherAdviceGround` grounds all weather topics in the same seeded truth for every source, so `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) deliver the same decisions at 0¢ with more noise (`info-advice.ts:104-153`, `:513-603`). No paid-weather-specific value-of-information or avoided-loss readout exists.
- **Consequence:** The two weather losses the service advertises (frost damage, storm exposure) are already avoidable for free through engine-authoritative gates. The paid delta is a narrower display band plus an extra gate that can false-positive (PW-H1). Source cannot demonstrate that 2,000¢/visit or 18,000¢/year buys a net avoided weather loss; no fixed-seed 365-day run was executed.
- **Fix:** Give the paid service a unique, state-derived decision capability that free sources lack — e.g. let the delivered paid forecast alter a frost-smart harvest-quality decision or a pre-storm protect action that the free gate cannot express — and publish a value-of-information readout that prices avoided loss against the fee for all three sources on the same seed. Alternatively, reprice/reposition the service as a band-refinement product and correct the "avoid weather loss" framing.
- **Positive regression:** In a fixed-seed paired run, the paid-source arm has strictly higher NAV or lower graded loss than the free-bulletin and no-advice arms after subtracting the fee.
- **Negative regression:** With no unique paid capability, the paired run shows no NAV advantage greater than 2,000¢ per visit, and the claim of economic viability is rejected.

---

## Medium

### PW-M1 - A purchased paid weather signal's `signalRef` is absent from the observation's `pendingAdvice` list

- **Evidence:** `buildObservation` builds `pendingAdvice` from `infoNetwork.pendingAdviceRequests` only (`src/farmbench/engine/observe.ts:4205-4218`); paid weather requests are stored separately in `infoNetwork.weatherSignalRequests` (`src/farmbench/tools/registry/info-advice.ts:715-722`) and are never projected there. The `signalRef` is returned once in the purchase tool result (`info-advice.ts:756`).
- **Consequence:** After the Night delivery, an agent that did not retain the purchase result has no observation-surface way to rediscover the delivered storm signal reference needed by the work-order gate; the opportunity is effectively one-turn-only.
- **Fix:** Extend `pendingAdvice` (or add `weatherPendingAdvice`) to map `weatherSignalRequests` with `id`, `sourceId`, `topic`, `signalRef`, `dueAt`, `costCents`, `ownerHours` under `ADVISORY_PROJECTION_BASIS`, and mirror delivered refs in the observation tail.
- **Positive regression:** After buying a paid storm read, the next observation lists a pending/delivered row with its `signalRef` and `enablingTool: get_advice`.
- **Negative regression:** A free-source weather read or a market-only advice call adds no weather pending row.

### PW-M2 - The advice invariant does not validate weather signal state or the frost decision field

- **Evidence:** `assertAdviceState` validates `adviceRequestKeys`, `pendingAdviceRequests` and `lastPriceSignal` (`src/farmbench/engine/state/invariants-extra.ts:1483-1561`) but never `weatherSignalRequests` or `deliveredSignals`. `assertInfoNetworkExtendedState` validates `adviceReads` id/source/topic/value/errorBand/dates (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:603-615`) but not the optional `minTempC` that gates harvest.
- **Consequence:** Corrupt or forged weather-signal entries (duplicate ids, out-of-range dates, non-finite decision values) can survive a validated tick and reach the work-order gate or a persisted snapshot, unlike the equivalent market advice state.
- **Fix:** In `assertAdviceState`, apply the same cap, unique-id, date-range, finite-noise/fidelity and cost/owner-hour checks to `weatherSignalRequests`, and validate every `deliveredSignals` entry with the `lastPriceSignal` rules. In `assertInfoNetworkExtendedState`, require `read.minTempC` to be finite and in a physical range whenever present.
- **Positive regression:** A state with a duplicate weather signal id or an out-of-range `minTempC` fails `assertStateInvariants` at the tick that introduces it.
- **Negative regression:** All legitimately purchased weather states, including across the year boundary, still validate.

### PW-M3 - A subscription can only lapse; there is no explicit cancel action

- **Evidence:** `subscribe` has no `action=cancel` branch and no `unsubscribe` tool exists (`src/farmbench/tools/registry/info-economy.ts:466-582`). Lapse is purely inclusive expiry plus pruning (`info-subscriptions.ts:142-147`), with a re-subscribe hint in `get_advice` (`info-advice.ts:408-431`).
- **Consequence:** The prompt asks for a defined, non-destructive cancellation outcome; the engine offers only passive expiry. An agent cannot stop coverage mid-term (e.g. before a long absence) without waiting for the clock, though no fee is refunded either way.
- **Fix:** Add `action: 'cancel_subscription'` to `subscribe`, keyed by `subscriptionId`, that marks the record cancelled (or truncates `expiresAt` to the current inclusive date) with no refund, is idempotent, and leaves `professional_fees`/cash intact; document lapse-only behaviour if cancellation is intentionally out of scope.
- **Positive regression:** Cancelling mid-term makes `advisedVisitCostCents`/`adviceSubscriptionMultiplier` treat coverage as inactive the same day and returns a specific code; re-subscribing charges 18,000¢ once.
- **Negative regression:** A cancel of an already-expired or unknown id returns a specific, non-destructive code with no cash movement.

### PW-M4 - `frostHarvestGateForField` is an exported authority with no live caller

- **Evidence:** `frostHarvestGateForField` and its parity assertion are exported in `src/farmbench/engine/water-operations.ts:810-842`, but grep finds no production caller; the live gates call `frostHarvestGate` directly (`src/farmbench/tools/registry-work-orders.ts:1087`, `src/farmbench/tools/registry-work-order-harvest.ts:533`). The function adds the perennial-block crop fallback and field buffer that the direct calls do not all share.
- **Consequence:** The documented field-level frost authority (including pure perennial blocks) is dead; an agent cannot rely on a single field-aware verdict, and two call sites duplicate the buffer/hardiness logic.
- **Fix:** Route both live harvest gates through `frostHarvestGateForField(field, forecastMinC, override)` so the field buffer and perennial fallback are consumed, or remove the exported-authority claim from `lat.md/weather.md` and the doc block if the direct calls are intended to remain.
- **Positive regression:** A pure perennial-block field and an annual stand of the same crop produce the same frost verdict through the shared helper.
- **Negative regression:** A non-frost-tender crop still returns `gated: false` and parity holds.

---

## Low

### PW-L1 - "2,000¢ subscription" terminology drifts from the two-price source model

- **Evidence:** The prompt persona says "subscribe for 2,000¢"; source has a 2,000¢ **per-visit** fee on `paid_weather_service` (`info-network.ts:127`) and an 18,000¢/365-day `weather_premium` subscription that waives the visit fee (`info-subscriptions.ts:47-58`). The profit lever already states both prices (`profit-opportunities.ts:398-402`).
- **Fix:** Align the prompt/documentation wording to "buy a 2,000¢ paid forecast visit, or an 18,000¢/year subscription that waives it"; no engine change required.
- **Positive regression:** Documentation and tool descriptions name both prices and the waiver condition.
- **Negative regression:** The tool still charges exactly 2,000¢ per uncovered visit and 18,000¢ per year.

### PW-L2 - `ADVICE_HEAT_TRIGGER_C` is module-private while `heatRisk` is published

- **Evidence:** `ADVICE_HEAT_TRIGGER_C = 32` is a private const in `src/farmbench/tools/registry/info-advice.ts:88` used to set `heatRisk` at `:796-798`, but consumers cannot read the threshold from the published result.
- **Fix:** Export the constant (or publish it in the heat result/topic data) and reference it from any heat gate added for PW-H2.
- **Positive regression:** A heat result includes `heatTriggerC: 32` and a consumer can compare against it.
- **Negative regression:** No heat signal means no `heatRisk` field.

### PW-L3 - `cold` and the generic `weather` topic publish a min-temp forecast with no cold index, gate or distinct topic data

- **Evidence:** `cold` and `weather` fall through `weatherAdviceGround` to the same `minTempC` forecast with empty `topicData` (`src/farmbench/tools/registry/info-advice.ts:151-153`), while only `frost` adds gate data and `storm`/`heat` add their own. No cold-index constant or alert exists.
- **Fix:** Either publish a defined cold index/threshold and wire it to the gate added in PW-H2, or document these topics as plain forecast reads and remove them from the "alerts" framing.
- **Positive regression:** A cold topic result names its threshold and decision effect; a generic weather read stays advisory.
- **Negative regression:** Unknown topics still return `INVALID_TOPIC`.
