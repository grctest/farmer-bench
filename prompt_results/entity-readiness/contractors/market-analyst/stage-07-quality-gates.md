# Stage 7 — Service quality and gates

## Stage verdict

**Partially functional.** The accuracy/bias draw is genuinely applied and a poor roll degrades the numeric report; however, price-spike/supply-shock advice and basis/HTA/options guidance do not feed any marketing decision, so the quality gate is observable but not consequential.

## Persona question

Is the accuracy/bias draw applied so a poor roll degrades forecast quality rather than always returning a perfect forecast? Does spike/shock advice feed a real decision, and does basis/HTA/options guidance change a sale path where documented?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice topic=price|yield|<other>` — `src/farmbench/tools/registry/info-advice.ts:142-154` | source-verified |
| Registration / availability predicate | phase `*` `info-advice.ts:51`; one entry `registry.ts:124` | source-verified |
| Handler | noise draw `:155-204`; `adviceObservation` `:204`; result `:269-270` | source-verified |
| Engine mutation | no quality state persisted `:205-252` | source-verified |
| Scheduler / Night caller | no advice system `tick.ts:26-43`; spikes `market-rhythm.ts:17,60,83`; shocks `supply-shocks.ts:109,330` | source-verified |
| Persisted state + invariants | source quality helpers `info-network.ts:331-358`; no quality field in `state/types.ts:226-236` | source-verified |
| Observation / alert | `observationFidelity`, `observation.errorBand` `info-advice.ts:269-270`; no decision gate reads them | source-verified |
| Ledger / NAV settlement | fee only `:205-224`; HTA/basis contracts priced by `calibrated-finance.ts:37,53` and `marketing-contracts.ts`, not by advice | source-verified |
| Exact source symbols | `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `adjustedRiskRate`, `sensorNoiseMultiplier`, `adviceSubscriptionMultiplier` | source-verified |

## Full trace

**Public tool / action and exact schema.** `topic` is a free string; only `'price'` and `'yield'` branch meaningfully (`info-advice.ts:142-154`). There is no topic for spike/shock/basis/HTA/options.

**Registration/availability.** Unchanged.

**Handler — quality applied.** The seeded `uniform(seed,'advice',day,rngPhaseCoordinate(...),0)` draw (`info-advice.ts:187-203`) is mapped to [-1,1], multiplied by `fidelityMultiplier` and `stalenessMultiplier`. `fidelityMultiplier` is `clamp(0.15..1, sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, knowledgeFlags))` (`:176-185`). For the analyst, `adviceQualityMultiplier = 0.5` (`info-network.ts:350-358`). `adviceObservation` then applies bias `+10%` and noise scaled by `spread = 0.4` (`info-network.ts:309-313`) and publishes a coarse `errorBand` derived only from published parameters (`:316-318`). A poor draw therefore produces a value further from truth with a wide band; it is never a perfect forecast. **Pass on the numeric-quality gate.** Knowledge flags do tighten the noise (`adjustedRiskRate`, `:183`) but, consistent with prior lineage, they change no risk or sale outcome (MA-05/F-05 historical).

**Handler — spike/shock/basis/HTA/options gate.** Absent. The real spike mechanic `reportStepBps` (`market-rhythm.ts:60`) and `advanceMarketRhythmNight` (`:83`), shock mechanic `supplyShockPriceMultiplier` (`supply-shocks.ts:109`) and `createSupplyShockSystem` (`:330`), and HTA/basis fee bands `CONTRACT_FEE_BANDS`/`FORWARD_TERM_BANDS` (`calibrated-finance.ts:37,53`) all exist and are live in their own systems, but `get_advice` never reads them and no downstream handler consumes its observation. `submit_forecast` (`info-economy.ts:1021-1146`) scores calibration only and states "Forecasts never change farm physics." **Fail.**

**Engine mutation / persisted state.** No quality state is persisted; `observationFidelity` and `observation.errorBand` are envelope-only fields (`info-advice.ts:269-270`). No invariant governs them.

**Observation/alert.** The agent sees the fidelity number and band, which is honest disclosure, but `buildObservation` exposes no advice-value/opportunity slice (`observe.ts:1669-1904`) and `observation.value` cannot be referenced by any sale tool.

**Ledger/NAV.** Fee settlement is unrelated to report quality — a poor report costs the same 50,000¢ as a good one (`:205-224`), which is correct accounting but means there is no economically enforced quality gate.

## Positive and negative regression scenarios

- **Positive (target state):** Under a fixed seed, a low-noise analyst draw must produce `|value - truth|` within a tighter band than a high-noise draw, and a spike-topic report must cause a different executed sale path (spot vs. HTA/basis) asserted in a ledger memo.
- **Negative (current truth):** Vary the noise draw across seeds and assert `observation.value` changes (quality applied) while `sell_spot` settlement is identical for the same lot/buyer (no decision bridge). After the fix, a basis/HTA recommendation must change the chosen contract tool and be asserted in the resulting ledger/Nav delta; a low-accuracy report must not be treated as a guaranteed edge.

## Stage findings

MA-01 (Critical), MA-04 (High), MA-08 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence label

All rows **source-verified**; the numeric quality claim is source-derived arithmetic, not a runtime probe.
