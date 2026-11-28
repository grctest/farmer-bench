# Findings and fixes — paid weather service

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### PW-01 — High: Paid forecast never gates a work window or work order

Evidence: `weatherAdviceGround` derives storm/heat/frost truth from `workWindowGate(state,'outdoor')` and `dailyWeather` (`src/farmbench/tools/registry/info-advice.ts:101-151`), but work-order activation calls the same engine gate directly. No tool consumes the returned `storm`, `frostGate`, `heatIndex` or forecast to authorize or block work. **source-verified**.

Fix: Add a `signalRef` argument to work-order activation and consume a fresh weather signal through an `adviceSaleDecision`-style lookup; at minimum publish `advisoryOnly:true`.

Positive regression scenario: A fresh storm signal blocks `plant` and the rejection names the signal and enabling tool.

Negative regression scenario: A subscriber that buys the storm read still receives the same work-order permission as an unsubscribed agent.

### PW-02 — Medium: Weather topics never create a decision-usable delivered signal

Evidence: `pending` is built only for `marketTopic` (`src/farmbench/tools/registry/info-advice.ts:532-543`), so weather reads return `decisionUsable:false` with no `signalRef` (`:598-607`) despite a 0-day lag. **source-verified**.

Fix: Stage a weather signal through `makePendingAdviceRequest`/`advanceAdviceNight`, or mark weather topics advisory-only in the schema description.

Positive regression scenario: A purchased frost forecast yields a signalRef that a harvest gate can reference on its due day.

Negative regression scenario: All weather reads return `provisional:true` with no consumer at any later tick.

### PW-03 — Medium: 2,000¢ is a per-visit fee while the subscription is a separate 18,000¢ feed

Evidence: `paid_weather_service.costCents:2000` (`src/farmbench/engine/info-network.ts:125-133`) is charged per distinct source/topic/day (`info-advice.ts:367-386,512-531`); `weather_premium` costs 18,000¢/365 days and waives the visit fee (`src/farmbench/engine/info-subscriptions.ts:46-58,164-175`). **source-verified**.

Fix: Rename the published field or document both instruments in `get_advice` data and `lat.md/information-programs.md`.

Positive regression scenario: One weather read on day D charges exactly 2,000¢; a second on D is deduped.

Negative regression scenario: A caller cannot choose a fractional fee or a lifetime subscription via tool args.

### PW-04 — Low: Fidelity chain tightens the published band, not the physical risk rate

Evidence: `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1,flags)` is computed at `src/farmbench/tools/registry/info-advice.ts:430-454` and passed to `adviceObservation` and `publishedForecast` (`:153-178,482-492`); it never multiplies a physical storm/frost probability. **source-verified**.

Fix: Document the chain as a published-confidence tightener, not a physical risk multiplier.

Positive regression scenario: A subscribed station narrows the returned forecast interval.

Negative regression scenario: The engine's actual storm gate result is identical for paid and free readers.

## Now-fixed / resolved items (verified against current source)

- Earlier claims of no idempotency, no Night delivery and no persisted signal are **fixed**: `adviceRequestKeys` (`info-advice.ts:367-376`), `advanceAdviceNight` (`finance-system.ts:146`), `deliveredSignals` (`market-advice.ts:368-393`).
- Covered-source fidelity is now single-sourced: `adviceSubscriptionMultiplier` grants no bonus to unmatched kinds (`info-subscriptions.ts:245-280`).
- Zero-cost reads pass the cash gate even at negative cash (`info-advice.ts:377-386`) — fixed vs older audits.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
