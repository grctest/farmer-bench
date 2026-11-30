# Findings and fixes — paid weather service (re-run 3)

All findings were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of the current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

## Ranked findings

### PW-01 — Medium (was High): Paid frost advice gates harvest, but storm/heat alerts do not gate work

**Evidence (source-verified).** `weatherAdviceGround` derives storm/heat/frost truth from `workWindowGate`, `dailyWeather` and `frostHarvestGate` (`src/farmbench/tools/registry/info-advice.ts:102-151`). A **new live consumer** exists: `src/farmbench/tools/registry-work-orders.ts:442-466` calls `activeAdviceReads` for a `paid_weather_service` read with `minTempC` that trips `frostHarvestGate` and returns `FROST_RISK`, blocking a `harvest` work order while the read is fresh. No tool consumes `storm`, `heatIndex` or the returned forecast to authorize/plant/spray — those work-order paths call the engine `workWindowGate` directly (:420-436). The prior "never gates a work order" claim is therefore only partly true.

**Fix (exact file/symbol).** Extend the `registry-work-orders.ts:442-466` pattern to storm/heat (e.g. a `signalRef`/`adviceReadId` argument on work-order activation consumed through a fresh weather signal), or publish `advisoryOnly:true` for non-frost weather topics.

**Positive regression scenario.** A fresh storm signal blocks `plant` and the rejection names the signal and enabling tool.

**Negative regression scenario.** A subscriber that buys the storm read still receives the same plant permission as an unsubscribed agent (current state) — acceptable only if explicitly marked advisory-only.

### PW-02 — Medium: Weather topics never create a decision-usable delivered signal

**Evidence (source-verified).** `pending` is built only for `marketTopic` (`info-advice.ts:564-575`), so weather reads return `decisionUsable:false` with no `signalRef`/`dueAt` (:628-639) despite 0-day lag. Only the immediate provisional observation is returned.

**Fix (exact file/symbol).** Stage a weather signal through `makePendingAdviceRequest`/`advanceAdviceNight`, or mark weather topics advisory-only in the schema description.

**Positive regression scenario.** A purchased frost forecast yields a `signalRef` that a harvest gate can reference on its due day.

**Negative regression scenario.** All weather reads return `provisional:true` with no consumer at any later tick (current state).

### PW-03 — Medium: 2,000¢ is a per-visit fee while the subscription is a separate 18,000¢ feed

**Evidence (source-verified).** `paid_weather_service.costCents:2000` (`info-network.ts:125-133`) is charged per distinct source/topic/day (`info-advice.ts:367-386,393-398,544-563`); `weather_premium` costs 18,000¢/365 days and waives the visit fee (`info-subscriptions.ts:46-58,164-175`).

**Fix (exact file/symbol).** Rename the published field or document both instruments in `get_advice` data and `lat.md/information-programs.md`.

**Positive regression scenario.** One weather read on day D charges exactly 2,000¢; a second on D is deduped.

**Negative regression scenario.** A caller cannot choose a fractional fee or a lifetime subscription via tool args.

### PW-04 — Low: Fidelity chain tightens the published band, not the physical risk rate

**Evidence (source-verified).** `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1,flags)` is computed at `info-advice.ts:462-486` and passed to `adviceObservation` and `publishedForecast` (:514-524,184-209); it tightens forecast confidence intervals, never a physical storm/frost probability, and `weatherAdviceGround` reads the engine's real gate state.

**Fix (exact file/symbol).** Document the chain as a published-confidence tightener, not a physical risk multiplier.

**Positive regression scenario.** A subscribed station narrows the returned forecast interval.

**Negative regression scenario.** The engine's actual storm-gate result is identical for paid and free readers.

## Now-fixed / resolved items (verified against current source)

- **"Paid forecast never gates any work order" — PARTIALLY RESOLVED.** A fresh paid frost read now blocks `harvest` via `registry-work-orders.ts:442-466` (`FROST_RISK`, `adviceReadId`, `enablingTool:'get_advice'`). Retained as PW-01 at reduced severity for the ungated storm/heat topics.
- **No idempotency / no persisted signal — FIXED.** `adviceRequestKeys` (`info-advice.ts:402-407`), `advanceAdviceNight` (`finance-system.ts:146`), `deliveredSignals` (`market-advice.ts:368-393`).
- **Covered-source fidelity single-sourced — FIXED.** `adviceSubscriptionMultiplier` grants no bonus to unmatched kinds (`info-subscriptions.ts:245-280`).
- **Zero-cost reads pass the cash gate even at negative cash — FIXED** (`info-advice.ts:409`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seeds 1-3 are referenced only via committed baseline artifacts and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
