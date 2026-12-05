# Stage 2 — Fidelity (noise tightening, hidden-truth safety)

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Multipliers published in `get_sensors`/`get_subscriptions`/`get_advice` results |
| Reachable | Pass | Helpers: `sensorNoiseMultiplier` (`info-sensors.ts:185-202`, dedup by sensorId:field, floor 0.15), `subscriptionNoiseMultiplier` (`info-subscriptions.ts:158-169`, floor 0.15), `adviceQualityMultiplier` (`info-network.ts:398`) |
| Executed | Pass | Scouting: `scoutingSensorMultiplier`+subscription in `scout_field_visit` (`info-economy.ts:631ff`) and `field-work.ts:771`. Advice: fidelity = sensor×subscription×`adviceQualityMultiplier`×knowledge-flag, floored 0.15 (`tools/registry/info-advice.ts:510-534`), noise drawn on `advice` stream |
| Effective | Partial | Band-limited to covered kinds: sensor kinds per focus (`sensorKindsForFocus:205-216`); subscription per-source coverage (`adviceSubscriptionMultiplier:252-287`, returns 1 if uncovered). Gaps: yield topic gets sensorMultiplier=1 (yield_monitor never helps yield advice, `info-advice.ts:510-515`); market terminal only via price topic |
| Observable/recoverable | Pass | `adviceObservation` publishes value±band from published params, omits `truth` (lat `information-programs.md#Advice and rumours` + code); freshness via `infoNotExpired`/`ADVICE_FRESHNESS_DAYS` |
| Settled/durable | Pass | Fidelity captured at request time into pending signal; `advanceAdviceNight` re-derives with captured fidelity (lat `marketing-channels.md#Advice-led spot decisions`) |
| Repeatable/economical | Partial | Dedup prevents stacking identical sensors (floor 0.15) — but `buy_sensor quantity>1` charges for copies the dedup then ignores (F110-02) |

## Trace

Purchase (stage 1) → `activeSensors/activeSubscriptions(current)` at each read → kind/coverage-filtered multiplier product → `adviceObservation(source, truth, noise, fidelity)` / `scoutingObservation` → band published, truth field stripped → delivered signal persisted (`market-advice.ts#advanceAdviceNight`) → consumed stage 5. Hidden truth never serialized: published observation built from reported value + published band params (source-verified in `info-network.ts`; lat summary agrees).
