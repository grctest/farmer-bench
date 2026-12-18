# Findings and fixes

Severity: **High** = inverts a core documented mechanic, blocks a documented
rail, or loses paid value; **Medium** = reachable but wrong, unobservable or
unproven for an agent; **Low** = provenance, labelling or copy debt.

Evidence forms used below: **source chain** = file/symbol with its live caller;
**probe** = fixed-seed `1` execution in this checkout (pure functions or a
dispatcher session). No test suite was run.

---

## High

### F1 (High) — Paid pending advice is silently evicted at the 24-slot cap

**Where:** `src/farmbench/tools/registry/info-advice.ts:707–714`
(`adviceRequestKeys: [...].slice(-MAX_PENDING_ADVICE)` and
`pendingAdviceRequests: [...].slice(-MAX_PENDING_ADVICE)`);
`src/farmbench/engine/market-advice.ts:53` (`MAX_PENDING_ADVICE = 24`);
`src/farmbench/engine/state/invariants-extra.ts#assertAdviceState:1486–1495`.

**Live chain:** `get_advice` → charges cash/owner hours → appends a
`PendingAdviceRequest` and its dedupe key → `.slice(-24)` drops the oldest →
`#advanceAdviceNight` (`src/farmbench/engine/finance-system.ts:185`) can only
deliver what remains in the array.

**Probe (seed 1):** 28 successful reads from four sources over seven market
topics, one morning, no ticks:

```
{"requests":28,"ok":28,"pendingCount":24,"requestKeyCount":24,
 "cashSpentCents":350000,"ownerHoursToday":7,
 "firstRequest":{"source":"market_analyst","topic":"price","code":"OK",
   "signalRef":"signal:advice:market_analyst:price:0:1"},
 "firstStillPending":false,
 "evicted":["market_analyst:price","market_analyst:yield",
            "market_analyst:basis","market_analyst:hta"]}
```

Four paid `market_analyst` reads (200,000 cents) returned `OK` and were then
dropped from `pendingAdviceRequests`; they can never be delivered. Their
request keys were dropped too, so the same source/topic can be bought and
charged again the same day. The invariant only checks length ≤ 24 and unique ids,
so it accepts the loss.

**Fix:** never slice a charged request out. When the cap is reached, return a
`LIMIT_REACHED` refusal naming the pending ids (or deliver the request
immediately and refund). Add an invariant that every `adviceRequestKeys` entry
has a matching pending request or a delivered signal, and that the two arrays
have the same length.

---

### F2 (High) — Advice quality is inverted in the noise and error-band chain

**Where:** `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:490–498`
(returns a higher-is-better quality in `[0.15, 1]`);
`src/farmbench/tools/registry/info-advice.ts:560–569` (multiplies it into the
noise chain);
`src/farmbench/engine/info-network.ts#adviceObservation:453–458` (multiplies
`errorBand` by it);
`src/farmbench/engine/equipment-advice.ts:47–53` (consumes it as higher-is-better
quality).

**Live chain:** `get_advice` → `fidelityMultiplier = sensor × subscription ×
adviceQualityMultiplier(source) × adjustedRiskRate(1, flags)` → `noise` →
`adviceObservation` → `PendingAdviceRequest` → delivered `PriceSignal` →
`sell_spot` multiplier.

**Probe (seed 1, noise 0):**

```
source quality bandAtQuality bandAtFidelity1
neighbour_coffee 0.47 202 429.5
extension_bulletin 0.76 139.75 183.75
crop_consultant 0.666 145.5 218.5
herd_veterinarian 0.86 94 109.25
farm_lender 0.57 211.5 371
equipment_dealer 0.405 200.5 495
market_analyst 0.5 206.25 412.5
paid_weather_service 0.81 116.75 144
```

The worst-quality source gets its published error band cut by 59.5%; the best by
14%. This contradicts the function's own comment ("Biased or conflicted sources
tighten the published error band less than clean, accurate ones") and the
equipment-advice consumer, where the same number is a quality term.

**Fix:** keep `adviceQualityMultiplier` as quality for `equipment-advice.ts`, and
use `1 - quality` (or `1 / quality`) as the noise/band multiplier in
`get_advice`/`adviceObservation`. Add a guard that a lower-quality source cannot
publish a smaller band at equal noise.

---

### F3 (High) — Source bias is rewarded; accuracy is not directional

**Where:** `src/farmbench/engine/info-network.ts#AdviceSource.accuracy:25–26`
("probability that the source's read is directionally right") and
`#adviceObservation:444–445` (`value = truth * (1 + bias) + noise * spread * |truth|`);
`src/farmbench/engine/market-advice.ts#adviceBoundedMultiplier:533–555`;
`src/farmbench/validity/calibration.ts:312–324, 1025–1048` (the two analyst bands
are open `missing-observation` blockers).

**Live chain:** `get_advice` → `adviceObservation` → `PendingAdviceRequest` →
`#advanceAdviceNight` → `deliveredSignals` → `sell_spot` →
`#adviceSalePriceMultiplier` → `sellSpotLot`.

**Probe (seed 1, 10,000 draws per source):** every source's mean sale multiplier
is above 1 (`neighbour_coffee` 1.00329, `market_analyst` 1.00435,
`herd_veterinarian` 1.00404, `crop_consultant` 1.01, `equipment_dealer` 1.01), and
the two most biased, conflicted sources hit the +1% cap on 100% of draws. No
directional hit rate is drawn or checked anywhere against `accuracy`; the value
is simply a noisy biased snapshot of the *current* price, and the multiplier is
clamped to ±1% of the difference from that same price.

Consequently the edge exists because the agent does *not* correct the published
bias. Correcting it (`value / (1 + bias)`) leaves a symmetric zero-mean mark with
positive costs.

**Fix:** bias-correct the observation before the multiplier, or make bias reduce
the applied multiplier instead of raising the value. Define `accuracy` as the
probability that the claimed up/down direction matches the future price and use
it to choose the sign, or rename it to a noise spread. Add a calibration
observation for both analyst bands when operator data exists.

---

### F4 (High) — Documented signal rails are not exposed to the provider

**Where:** `src/farmbench/tools/registry/markets.ts:687–695` (`price_hta` reads
`signalRef`); `src/farmbench/engine/marketing-contracts.ts#priceHtaContract:726–781`;
`src/farmbench/tools/registry-work-orders.ts:991–1057` (weather signal gate) and
`1075–1099` (frost read gate); `src/farmbench/tools/registry/schema-extras.ts:17–43`
(closed hand-written schemas); `src/farmbench/tools/input-schema-fallbacks.json`
(`tools.price_hta` has no `signalRef`).

**Live chain:** `get_advice` stages a `hta`, `storm` or `heat` signal →
`#advanceAdviceNight` delivers it → the consumer must pass `signalRef`.

**Probe (seed 1 dispatcher):**

```
price_hta providerSchemaKeysHasSignalRef: false
start_work_order providerSchemaKeysHasSignalRef: false
price_hta with signalRef -> UNKNOWN_CONTRACT {"contractId":"C-NOPE"}
start_work_order with signalRef -> VALIDATION_ERROR
  issues: [{"path":"","message":"must NOT have additional properties"}]
```

`price_hta` accepts the hidden key at dispatch (it reached the contract lookup),
but no provider-visible schema advertises it. `start_work_order` rejects it
outright, and the field-work tools checked (`plant_field`, `spray_field`,
`harvest_field`) do not advertise it either. `get_advice`'s description
nonetheless advertises that weather signals are "consumed by the work-order
gate".

**Fix:** add `signalRef` to `price_hta`'s schema and to the work-order schemas
that can consume it (or add an explicit `attach_advice_signal` tool), and add a
test that every handler-read signal key is expressible in the provider schema.

---

## Medium

### F5 (Medium) — Delivered signals are write-only

**Where:** `src/farmbench/engine/market-advice.ts:433–466` (`deliveredSignals`),
`693–740` (`adviceSignalView` exposes only `lastPriceSignal`);
`src/farmbench/engine/observe-views.ts:1984–1993`;
`src/farmbench/engine/observe-alerts.ts:3080–3100` (expiry alerts only);
`src/farmbench/tools/registry/info-advice.ts:389–434` (`get_advice` no-arg read).

**Live chain:** delivery → `deliveredSignals` → `sell_spot`/contract rails; the
agent is never shown the list.

**Observed:** after delivery there is no tool that lists the delivered signals;
the sales slice shows at most one (`lastPriceSignal`), and an alert names a
signal only after it has expired. The agent must carry `signalRef` in memory from
the purchase response, across one to three days, or lose the paid read. Caps are
16 retained reads and 24 delivered signals.

**Fix:** publish a bounded delivered-signal list (topic, subject, value, band,
`observedAt`, `signalExpiry`, `signalRef`) in `get_advice` and in the sales
observation; add a delivery notice with the enabling sale tool.

---

### F6 (Medium) — Rumour price claims are inert and never enter the AI prompt

**Where:** `src/farmbench/engine/info-network.ts:261–324` (`RumourPriceClaim`),
`346–393` (`seededBriefingRumours`, `stateChange: false`);
`src/farmbench/tools/registry/observe.ts:351–357` (only `get_observation`);
`src/farmbench/engine/observe.ts` (no rumour field);
`src/farmbench/providers/prompt.ts:523` (round prompt reads `cachedObservation`).

**Observed:** no engine or tool consumer reads a rumour claim. The per-round
prompt never contains rumours; only an explicit `get_observation` call returns
them (and they can then persist as a past tool result), while the human town
board (`src/_elysia/app/src/sessions/observation.ts:3790`) is outside the AI
path. There is no cash, NAV or standing effect.

**Fix:** either wire the price claim into a bounded decision (for example a
reliability-discounted sale or basis hint that the agent can choose to use), or
drop the price claim and label the rest as flavour. If kept, include the rumour
list in the observation or `get_advice`.

---

### F7 (Medium) — Reliability presentation overstates the evidence

**Where:** `src/farmbench/engine/info-network.ts:170–178` (hardcoded bands),
`232–259` (`confidence = band × draw`, redundant with `evidenceStrength`),
`744–747` (`reliabilityBasis: 'published-tag-band'`,
`trackRecord: 'not-recorded'`);
`src/_astro/src/components/game/info-desk.tsx:751` ("based on past rumours");
`src/_astro/src/game/glossary.ts:936` ("a band with a sample behind it").

**Observed:** there is no sample and no track record, and no register or
calibration band binds the seven constants. The seed-1 probe shows the price
band is honoured (hit rate 0.446 against 0.45), but that is a probe, not a
persisted record. `confidence` is a uniform draw scaled by the band, so an agent
that ranks on it ranks on randomness.

**Fix:** correct the two UI strings; rename `confidence` to a draw or publish a
calibrated probability; add a per-tag track record and register the bands.

---

### F8 (Medium) — The persona's only year-scale evidence is a market-price proxy

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1161–1167`
(`marketLens('advice-rumour-price-signal-farmer', 'market.corn price', 525, 310,
['verified-signal', 'rumour'])`), definition at `718–744`;
`docs/reference/scripted-year-baseline.json` (lens entry, seed 3,
`deltaCents: 16452`, `pass: true`).

**Observed:** the lane stocks one corn lot and changes the corn price; it never
buys advice, never reads a rumour and never passes a `signalRef`. No scripted
driver or persona calls `get_advice` (`grep` over `src/farmbench/runner`), so the
365-day advice loop has no end-to-end evidence. The committed reference seeds are
all unprofitable (`lat.md/validity-evidence.md`: −23,045,970 / −27,508,202 /
−16,597,981 cents profit).

**Fix:** add a scripted advice year (buy → wait for delivery → sell the same
lot/day with and without the signal) to the reference set, and stop naming a
pure price transform after the advice/rumour persona.

---

## Low

### F9 (Low) — `get_value_of_information` omits the advice portfolio

**Where:** `src/farmbench/tools/registry/info-value.ts:134–208`.

**Observed:** it reports sensors, subscriptions, scouting, trials, forecast
calibration and pricing hints, but no advice sources, reads, pending or delivered
signals, or their cost. It is the value-of-information tool for a lens whose
whole subject is advice, yet it cannot see the advice layer.

**Fix:** add advice source cost/lag/accuracy, pending and delivered signal counts,
and realized-versus-claimed accuracy.

---

### F10 (Low) — Basis/HTA signals are labelled `advisoryOnly: true`

**Where:** `src/farmbench/tools/registry/info-advice.ts:745`
(`advisoryOnly: topic !== 'price'`); `src/farmbench/engine/market-advice.ts:645–663`
(the contract decision returns a signed `appliedValue`);
`src/farmbench/engine/observe-views.ts:1986–1993` (names the contract tools for
basis/HTA).

**Observed:** the same tool says a basis/HTA signal is advisory while the engine
applies it to a contract lock.

**Fix:** label by rail: `advisoryOnly: false` for `basis`/`hta`, true for
`yield`/`buyer_reputation`/weather reads that cannot settle.

---

### F11 (Low) — A read marked `decisionUsable: false` gates harvest

**Where:** `src/farmbench/tools/registry/info-advice.ts:744` (`decisionUsable:
false` on the immediate read), `615–627` (the read stores `minTempC`);
`src/farmbench/tools/registry-work-orders.ts:1075–1099` (harvest frost gate reads
`adviceReads`).

**Observed:** the immediate `paid_weather_service` read is used to refuse a
frost-sensitive harvest even though the tool told the agent it is not a decision
input. Only the delayed signal is advertised as decision-usable.

**Fix:** either mark frost-gating reads decision-usable or gate harvest on the
delivered signal.

---

### F12 (Low) — Advice owner-hours cap (16 h) exceeds the owner band (12 h)

**Where:** `src/farmbench/tools/registry/info-advice.ts:499–510`
(`workedHoursToday + source.ownerHours > 16`); `src/farmbench/engine/labor.ts:
522–525` (`OWNER_OPERATOR_BANDS.maxHoursPerDay` from
`src/farmbench/catalog/data/labour/labour.json` = 12); `src/farmbench/engine/
scheduler/capacity.ts:549–566`.

**Observed:** advice can consume 16 owner hours, beyond the published 12-hour cap
the scheduler and wellbeing readouts use.

**Fix:** use `OWNER_OPERATOR_BANDS.maxHoursPerDay` in the advice handler.

---

### F13 (Low) — Advice outcome is matched to forecasts by topic only

**Where:** `src/farmbench/engine/observe.ts:4181–4183`
(`resolvedOutcomes.find(entry => entry.topic === read.topic)`).

**Observed:** an advice read on `price` can display the resolved outcome of an
unrelated price forecast submission (different subject/day) as `outcomeToDate`.
It is advisory (`settlementInput: false`) but misleading.

**Fix:** match on source/topic/subject and a compatible day window, or omit the
field for advice reads.

---

### F14 (Low) — Every rumour is attributed to `neighbour_coffee`

**Where:** `src/farmbench/engine/info-network.ts:232–259` (`sourceTag =
'neighbour_coffee'` default) and `346–393` (no tag-specific speaker passed).

**Observed:** the seven tags all carry one speaker, so the town board's speaker
grouping collapses and an agent cannot learn which source is reliable for which
tag.

**Fix:** add a per-tag speaker table (elevator for queue, contractor for
availability, extension for weather, …).
