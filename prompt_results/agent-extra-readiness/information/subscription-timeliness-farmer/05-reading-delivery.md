# Stage 5 — Reading delivery

**Question:** does the subscribed reading actually change value, or only the reported metadata?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: the `info` slice's precision/expiry fields are "advisory projection ... settlementInput: false: reading material for the next call, never a sale or settlement input." `lat.md/tools.md#Observations` and `lat.md/providers.md#Fidelity and perturbation`: observability changes what the model sees, never canonical state; readings must be bounded and dated.

## Traced live chain

The **value** of a paid read is produced by `src/farmbench/engine/info-network.ts#adviceObservation` (lines 429–468):

```
value = truth * (1 + bias) + noise * spread * |noiseScale|
errorBand = ceil((|bias| + spread) * max(1,|rounded|) * 1.5 * fidelity * 4) / 4
```

`noise` and `fidelity` come from `src/farmbench/tools/registry/info-advice.ts#get_advice`:

- `subscriptionMultiplier = adviceSubscriptionMultiplier(records, source.kind, current, source.id)` (551–556)
- `fidelityMultiplier = clamp(0.15, 1, sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier * adjustedRiskRate)` (560–569)
- `noise = (uniform('advice', seed, day, phaseCoord, 0)*2 - 1) * fidelityMultiplier * stalenessMultiplier` (580–597)
- `observation = adviceObservation(source.id, truth, noise, fidelityMultiplier)` (598–603), stored as `read.value` in `adviceReads` (615–627, 723).

So a covering subscription (e.g. `market_news` on `market_analyst`, multiplier 0.65) shrinks the noise amplitude and the error band of the actual stored value — not merely a label. The same `noise` and `fidelity` are persisted on the pending request (`makePendingAdviceRequest`, market-advice.ts lines 314–352) and reused at delivery (`adviceObservation(request.sourceId, grounded.truth, request.noise, request.fidelity)`, market-advice.ts lines 381–386).

Scouting is analogous: `info-economy.ts#scout_field_visit` and `field-work.ts#scout_field` pass the subscription-tightened `noiseMultiplier` into `createScoutingRecord` / `noiseFor`, which scale the seeded noise draw that sets `record.observation.values`.

**Important boundary:** the immediate `get_advice` observation is explicitly `decisionUsable: false` (info-advice.ts line 744) and its metadata fields live under `ADVISORY_PROJECTION_BASIS` (`observe.ts` ~4124). The prompt's rule — never accept improved metadata as proof a reading changed — is satisfied because `read.value` itself changes and is persisted; but the *decision-usable* value is the delayed signal (stage 7).

## What works

The subscription changes the persisted numeric reading value (advice and scouting) and narrows its band, with a 0.15 floor. The delivered signal reuses the same fidelity parameters, so the improvement survives delivery.

## What is broken / missing

- **F1 (MEDIUM, cross-stage):** the "only the delayed signal is decision-usable" contract is only wired for one source. `get_advice` stages a pending signal for market topics unconditionally (`pending`, lines 648–665) but stages a weather signal only under `weather !== null && source.id === 'paid_weather_service'` (`weatherPending`, lines 666–680); `staged = pending ?? weatherPending` (681). Weather topics (`weather`, `heat`, `cold`, `storm`, `frost`) are accepted from **any** source (no source restriction at lines 345–361, 436–446), but buying a weather read from, e.g., `market_analyst` (50,000¢) or `herd_veterinarian` (25,000¢) yields a changed `read.value` that can **never** become decision-usable, because no pending signal is created. The channel remains `decisionUsable: false` permanently — a paid reading with no usable effect. This is exactly the "changed value with no landing" edge the lens targets.
- Note: for the intended weather source (`paid_weather_service` + `weather_premium`), delivery is fine; F1 is about the other sources the tool happily charges.

## How to fix

In `info-advice.ts#get_advice`, either (a) restrict weather topics to `paid_weather_service` with an explicit `INVALID_TOPIC`/enabling-tool rejection before any charge, or (b) create a `weatherPending` for **every** source that supports a weather topic, preserving that source's `lagDays`, `visitCostCents` and `fidelityMultiplier`. Option (b) best matches the tool's published promise that "paid weather reads stage a decision-usable storm/heat/frost signal."
