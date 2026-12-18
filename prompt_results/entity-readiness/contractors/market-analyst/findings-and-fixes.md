# Findings and fixes

Fresh-campaign finding ids (`MA-1xx`) are independent of the `MA-01..MA-09`
labels used by the earlier acceptance test `tests/unit/entity-readiness/contractors-market-analyst.test.ts`;
those labels name earlier fixes and are not reused here.

**Counts: 17 findings - 0 Critical, 4 High, 5 Medium, 8 Low.**

| Id | Severity | Title | Stage |
|---|---|---|---|
| [MA-101](#ma-101) | High | Subject-blind advice request identity | 5, 13 |
| [MA-102](#ma-102) | High | Owner-hours seam never resets | 5, 12, 13 |
| [MA-103](#ma-103) | High | Bounded queues/keys evict paid requests and can desync | 5, 8, 10 |
| [MA-104](#ma-104) | High | Four advertised topics have no consumer | 2, 4, 7 |
| [MA-105](#ma-105) | Medium | Price signal anchored to request-day snapshot | 2, 4, 12 |
| [MA-106](#ma-106) | Medium | Accuracy label is not a directional hit rate | 2, 6, 7 |
| [MA-107](#ma-107) | Medium | Subscription dominates the per-read fee | 6, 12 |
| [MA-108](#ma-108) | Medium | Source-blind sale cap; free source reaches it | 6, 7, 12 |
| [MA-109](#ma-109) | Medium | Full-price reads for unusable source/topic pairs | 7 |
| [MA-110](#ma-110) | Low | `cropId` accepted at the boundary but ignored | 1 |
| [MA-111](#ma-111) | Low | No info observation slice at opening | 1 |
| [MA-112](#ma-112) | Low | Night delivery gives an effective two-day lag; backdated label | 3, 4 |
| [MA-113](#ma-113) | Low | Retained-read staleness path has holes | 13 |
| [MA-114](#ma-114) | Low | `sell_spot` accepts non-price signals with no effect | 2 |
| [MA-115](#ma-115) | Low | Advice multiplier reference differs from the price it scales | 2 |
| [MA-116](#ma-116) | Low | Incomplete invariant coverage of advice sub-state | 13 |
| [MA-117](#ma-117) | Low | Advice owner-hours gate hard-codes 16 instead of the published band (12) | 5 |

---

## MA-101

**Severity: High. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/market-advice.ts#adviceRequestId` (lines
144-150) and `#makePendingAdviceRequest` (lines 330-343);
`src/farmbench/engine/info-state.ts#adviceReadId` (lines 228-235);
`src/farmbench/tools/registry/info-advice.ts` (lines 711-714);
`src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` (lines
1486-1495).

**What is wrong.** The dedupe key includes the crop subject
(`adviceRequestKey(sourceId, topic, current, subjectId)`), so the engine
advertises same-day reads for the same source/topic on different crops
(`lat.md/marketing-channels.md`: "same-day deduplication distinguishes crops, and
delivery retains the requested subject"). But the pending request id, the
`signalRef` and the retained read id are all
`advice:<source>:<topic>:<year>:<day>` with no subject. Buying `price` for corn
and then for soybeans on the same day creates two pending entries with the same
id, which `assertAdviceState` rejects
(`new Set(pending.map(r => r.id)).size !== pending.length`). Through the
dispatcher the second call returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION`;
through a direct `runTick` caller the hub throws. Even without the invariant,
`deliveredSignals[signalRef]` would keep only the second signal and
`recordAdviceRead` would replace the first retained read.

**Why it matters.** A documented multi-crop workflow is impossible, and the
failure is reported as a generic invariant violation rather than a domain code.
The agent loses a round and cannot tell what it did wrong.

**Fix.** Make the identity subject-aware:
`adviceRequestId(sourceId, topic, current, subjectId?)` returning
`advice:${sourceId}:${topic}:${subjectId ?? '-'}:${current.yearIndex}:${current.day}`,
use it for `PendingAdviceRequest.id` and `signalRef` in
`makePendingAdviceRequest`, and pass the subject into `adviceReadId` in
`src/farmbench/engine/info-state.ts`. Keep `adviceRequestKey` as the dedupe
authority.

**Regression scenarios.**
- Positive: same day, `get_advice price corn_id=corn` then `crop_id=soybean` ->
  two pending requests with distinct ids; both delivered; both `signalRef`s
  resolve; `assertStateInvariants` passes.
- Negative: repeating the same source/topic/crop the same day still returns
  `DUPLICATE_ADVICE_REQUEST` and posts no second fee.

---

## MA-102

**Severity: High. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (lines
165-169) and `#chargeAdviceHours` (lines 172-196);
`src/farmbench/tools/registry/info-advice.ts` (lines 499-510, 705-706);
`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (lines 381-425).

**What is wrong.** Night resets `wellbeing.workedHoursToday` to 0, but
`infoNetwork.adviceOwnerHoursToday` is never reset. `adviceOwnerHoursToday`
returns `max(wellbeing.workedHoursToday, seam)`, so from the second day on it
returns yesterday's accumulated total. The 16-hour check is therefore a
season-long cap, not a daily one: after 64 analyst reads (16 / 0.25) every further
read returns `NO_OPERATOR` with `limitHours: 16`.

**Why it matters.** The provider becomes unusable partway through a 365-day
season, and the error message claims a daily limit that is not being enforced.

**Fix.** Reset the seam with the day: in the Night wellbeing advance set
`adviceOwnerHoursToday: 0` beside `workedHoursToday: 0` (or remove the seam and
derive the budget from `wellbeing.workedHoursToday` alone). Keep the
legacy-state fallback, and read the cap from
`OWNER_OPERATOR_BANDS.maxHoursPerDay` (see MA-117).

**Regression scenarios.**
- Positive: one read on day 1 and one on day 2 -> both succeed; `adviceOwnerHoursToday`
  is 0.25 at the start of day 2 before the second read.
- Negative: 64 reads within one day still hit `NO_OPERATOR` at 16 hours.

---

## MA-103

**Severity: High. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts` (lines 707-722);
`src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE` (line 53) and
`#advanceAdviceNight` (lines 433-458).

**What is wrong.** `adviceRequestKeys`, `pendingAdviceRequests` and
`weatherSignalRequests` are each sliced to the last 24, and `deliveredSignals`
is also sliced to 24. A 25th paid request appends its key and then drops the
oldest pending request, which has already been paid for and can never be
delivered; the oldest delivered signal is likewise dropped before it can be used.
The key list is shared across all sources and topics while the market pending
list is not: 24 later weather reads can evict a still-pending market key, after
which re-buying that topic either double-charges the same information or creates
a duplicate pending id (with the MA-101 invariant consequence).

**Why it matters.** A path exists that charges 50,000c and drops the report,
and another that can charge twice for one report - both directly contrary to the
prompt's "no path charges the fee while dropping the report".

**Fix.** Treat the queue as capacity: when the market pending list is full,
reject the request with a specific `ADVICE_QUEUE_FULL` code before posting the
fee instead of slicing. Retain dedupe keys as long as their pending request or
read is retained (one record per request), and prune them on delivery/expiry.
Keep delivered signals until their decision expiry rather than slicing blindly
(or surface an explicit eviction notice). Add `ADVICE_QUEUE_FULL` to
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.

**Regression scenarios.**
- Positive: with 24 pending, a 25th request is rejected with `ADVICE_QUEUE_FULL`,
  posts no fee, and all 24 original requests still deliver.
- Negative: after one request is delivered, a new request is accepted and a
  same-day duplicate is still refused.

---

## MA-104

**Severity: High. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/market-advice.ts#ADVICE_TOPICS` (lines 33-41)
and `#adviceTopicTruth` (lines 232-311); `src/farmbench/tools/registry/info-advice.ts`;
options rails in `src/farmbench/tools/registry/advanced-systems.ts`.

**What is wrong.** Delivered signals for `options`, `supply_shock`, `yield` and
`buyer_reputation` are read by no settlement or ordering path.
`adviceSalePriceMultiplier` returns 1 for every non-price topic, no options tool
accepts `signalRef`, and the supply-shock context is advisory. (`basis` and
`hta` are now wired - see the resolved list - so the earlier blanket caveat is
superseded for those two.)

**Why it matters.** Four advertised paid capabilities are record-only. The
topic truth exists and the fee is charged, but the signal changes nothing the
agent can act on.

**Fix.** Either wire them or stop selling them as decision-usable:
- `options`: add `signalRef` to `open_option`/`settle_option` and an
  `adviceOptionDecision` mirroring `adviceHtaDecision`.
- `supply_shock`: let input-market ordering consume a fresh shock signal as a
  bounded price-adjustment input (`src/farmbench/tools/registry/inputs.ts`).
- `yield`: remove it from `ADVICE_TOPICS` or expose it through a harvest-plan
  read that changes a decision.
- `buyer_reputation`: if advisory-only is intended, mark it explicitly in
  `ADVICE_TOPICS` metadata and stop staging a decision-usable signal.
Alternatively split `ADVICE_TOPICS` into `SETTLEMENT_ADVICE_TOPICS` and
`ADVISORY_ADVICE_TOPICS`, publish the classification in every `get_advice`
result, and never label advisory topics `decisionUsable`.

**Regression scenarios.**
- Positive: each topic either changes a settlement input (option premium/floor,
  input order price, harvest plan, buyer selection) or is returned as
  advisory-only with `decisionUsable: false` and no delivered decision signal.
- Negative: `price`, `basis` and `hta` rails keep their existing behavior and
  cap.

---

## MA-105

**Severity: Medium. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`
(lines 521-555); `src/farmbench/tools/registry/info-advice.ts` (lines 524-538,
659-664); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (lines 701-719).

**What is wrong.** The signal value is a request-day snapshot
(`groundedValue`), but the multiplier compares it with the *sale-day* engine
price: `drift = (value - current) / current`. After a favorable rally the same
"decision-usable" advice yields a negative adjustment (about 70% of draws at the
-1% floor after a +20% move); after a fall it yields a bonus.

**Why it matters.** The advice can reduce proceeds exactly when the market moved
in the seller's favor, which is the opposite of a timing recommendation. The
agent pays 50,000c for it.

**Fix.** Persist the anchor and apply the analyst's *estimated change*, not its
level: add `anchorValue` (request-day truth) to `PriceSignal` in
`makePendingAdviceRequest`, and compute
`drift = clamp((value - anchorValue) / anchorValue, +/- cap)` in
`adviceSalePriceMultiplier`. Publish the anchor beside `truthObservedAt`.

**Regression scenarios.**
- Positive: after a +20% market move a price signal no longer turns into a -1%
  penalty (multiplier stays in [1, 1 + cap]); after a -20% move it does not pay a
  windfall.
- Negative: the cap remains `ADVICE_SALE_PRICE_CAP_BPS`, forged `capBps` is still
  ignored, and stale/unknown references still fail before settlement.

---

## MA-106

**Severity: Medium. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/info-network.ts#AdviceSource.accuracy`
(lines 25-29) and `#adviceObservation` (lines 429-468).

**What is wrong.** `accuracy` is documented as the "probability that the
source's read is directionally right", but the implementation only uses it as a
noise scale (`spread = 1 - accuracy`). No direction is drawn and no hit/miss is
recorded. Combined with bias, the +/-1% clamp saturates: the analyst hits the
+1% cap ~69.6% of the time and the vet ~65.2%, despite a 0.30 accuracy gap.

**Why it matters.** The published label and the calibration band
(`src/farmbench/validity/calibration.ts` lines 1024-1048) describe a hit rate the
engine does not implement, so an agent reasoning about "60% right" is misled.

**Fix.** Either implement the documented draw (decide direction with
`uniform(seed, 'advice', ...) < accuracy`, record outcomes, and expose a hit
rate) or reword the field and calibration basis to "noise-scale parameter
(1 - spread)" in `info-network.ts`, `source-register.ts` and `calibration.ts`.
Keep bias as the explicit directional pull.

**Regression scenarios.**
- Positive (if implemented): over many seeded reads the realized directional hit
  rate is within tolerance of 0.60 for the analyst.
- Negative: bias still shifts the value, the error band is unchanged, and no
  hidden truth is exposed.

---

## MA-107

**Severity: Medium. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`
(lines 32-45); `src/farmbench/engine/info-network.ts` (analyst row, line 117);
`src/farmbench/tools/registry/info-economy.ts` (`subscribe`).

**What is wrong.** `market_news` costs 24,000c/year, waives the 50,000c analyst visit fee, removes the 1-day lag and multiplies advice noise by 0.65. One subscription is cheaper than a single read and strictly better on lag and fidelity.

**Why it matters.** The per-read price is dominated by its own subscription, so
the 50,000c fee is never a rational choice once the subscription exists; the
published fee misstates the real cost of using the analyst.

**Fix.** Rebalance the price ladder in `SUBSCRIPTION_CATALOG` and/or the analyst
`costCents`: e.g. raise `market_news` to a multiple of a read, or limit the
subscription to the fee waiver while keeping the lag/fidelity benefits as
separate products. Publish the resulting crossover in the source row.

**Regression scenarios.**
- Positive: for one read the read is cheaper than the subscription; for many
  reads the subscription is cheaper - a rational crossover exists.
- Negative: the waiver remains state-derived and a caller cannot set
  `costCents` (verified today by the committed MA-08 test).

---

## MA-108

**Severity: Medium. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
(line 65) and `#adviceBoundedMultiplier` (lines 533-555);
`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (neighbour row
lines 51-61).

**What is wrong.** Every source reaches the same global +/-1% clamp. The free
`neighbour_coffee` read (0c, 0.25h, 0.55/0.08) delivers the same signal shape with
expected +0.329%, versus the analyst's +0.435%. The analyst's incremental
+0.106% needs ~47,200,000c of advised sale to repay 50,000c.

**Why it matters.** The paid analyst is barely differentiated from a free source,
so the fee is not supported by the decision-quality difference.

**Fix.** Make the cap source-aware, e.g.
`cap = ADVICE_SALE_PRICE_CAP_BPS * adviceQualityMultiplier(sourceId) / maxQuality`,
or publish the expected-value comparison in the `get_advice` source list so the
choice is visible. Keep the global constant as the hard ceiling.

**Regression scenarios.**
- Positive: the analyst's expected multiplier is strictly and materially above
  the free neighbour's, and the cap never exceeds `ADVICE_SALE_PRICE_CAP_BPS`.
- Negative: a forged `capBps` is still clamped by the server constant.

---

## MA-109

**Severity: Medium. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts` (lines 345-361,
513-538, 666-680); `src/farmbench/engine/equipment-advice.ts` (lines 34-41).

**What is wrong.** Topic is not gated by source kind. A `market_analyst` weather
read costs 50,000c and stages no decision-usable signal (weather staging is
limited to `paid_weather_service`), an analyst `equipment` read returns no
recommendation (the dealer gate returns null) and a unit-odd number, and the
`yield`/`options`/`supply_shock`/`buyer_reputation` reads cannot be consumed by
anything.

**Why it matters.** The tool will happily sell a full-price read whose output is
useless from that source.

**Fix.** Gate topics per source kind and reject before charging with a specific
`TOPIC_NOT_OFFERED` code plus the source's supported list and the correct
enabling source (e.g. `paid_weather_service` / `equipment_dealer`).

**Regression scenarios.**
- Positive: `market_analyst` + `weather` -> `TOPIC_NOT_OFFERED` with
  `enablingSourceId: paid_weather_service`, no fee, no posting.
- Negative: `market_analyst` + `price`/`basis`/`hta` still succeeds.

---

## MA-110

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts` (line 278);
`src/farmbench/tools/registry.ts#aliasExpandedSchema` (lines 416-432);
`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (lines 360+).

**What is wrong.** The dispatch schema accepts `cropId` (the camelCase alias of
`crop_id`), but the handler reads only `crop_id`, and normalization mirrors
snake->camel, not camel->snake. A caller that sends only `cropId` silently gets
corn advice.

**Why it matters.** Silent subject substitution can make an agent believe it
priced soybeans when it priced corn.

**Fix.** Read `stringArgAny(input, 'crop_id', 'cropId', 'crop')` in
`infoAdviceToolEntries`.

**Regression scenarios.**
- Positive: `get_advice {source:'market_analyst', topic:'price', cropId:'soybean'}`
  grounds on soybean (`subjectId` soybean).
- Negative: omitting the crop still defaults to corn exactly as before.

---

## MA-111

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/scenario.ts` (lines 801-809);
`src/farmbench/engine/observe.ts#buildObservation` (lines 4112-4119).

**What is wrong.** Opening state has no `extendedSystems.infoNetwork`, so the
compact info slice (advice sources with fee/lag/accuracy/bias) is absent from the
default observation until the first information purchase. `get_advice` still
lists the sources, so discovery is possible, but the observation does not
advertise it.

**Why it matters.** The prompt's observability gate asks that the agent can see
the lag, fee and freshness; today that requires knowing to call `get_advice` first.

**Fix.** Emit the advice-source slice unconditionally in `buildObservation`
(from `PUBLISHED_ADVICE_SOURCES` with empty reads) rather than only when the
`infoNetwork` seam exists. This keeps opening-state hashes unchanged.

**Regression scenarios.**
- Positive: `buildObservation(buildStartingState(catalog))` contains
  `market_analyst` with `costCents: 50000`, `lagDays: 1`, `accuracy: 0.6`,
  `bias: 0.1`, `sellsRecommendation: false`.
- Negative: default state hash is unchanged (no state write).

---

## MA-112

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts` (lines 609-614,
748-761); `src/farmbench/engine/market-advice.ts` (lines 326-344);
`src/farmbench/tools/registry/markets-tool-sell-spot.ts` (line 131).

**What is wrong.** `decisionUsableAt` is the `dueAt` Night instant, but
`sell_spot` is evening-only: a signal delivered at Night D+1 is first usable at
the evening of D+2, so a 1-day source is effectively two days ahead of an
evening sale. Also `provisionalLabelDay = current - lagDays` is returned even
though the code comment says the lag is never carried by a backdated label.

**Why it matters.** An agent planning by `decisionUsableAt` will arrive one
phase too late, and the backdated label can be misread as an observation date.

**Fix.** Derive `decisionUsableAt` as the first phase in which a consumer can
run (next evening for `sell_spot`) and rename/remove `provisionalLabelDay` (or
label it explicitly as a lag-back label, not a truth date).

**Regression scenarios.**
- Positive: `decisionUsableAt` is an evening clock at or after `dueAt` for a
  sale-topic signal.
- Negative: no field is ever earlier than the request day, and `observedAt`
  stays the request day.

---

## MA-113

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts#staleRead` (lines
213-231) and the `adviceReadId` path (lines 291-302, 389-435);
`src/farmbench/engine/info-state.ts#MAX_ADVICE_READS` (line 206).

**What is wrong.** If `adviceReadId` names a fresh read, the handler falls
through to the generic free report instead of returning that read. If the read
was evicted from the 16-entry store, it is treated as absent and the generic
report is returned rather than `UNKNOWN_ID`.

**Why it matters.** The agent cannot confirm a retained read or tell "expired"
from "never existed", which is exactly the recovery information the gate asks
for.

**Fix.** Return a typed outcome from `staleRead`: `{kind:'current', read}`,
`{kind:'stale', read}` or `{kind:'unknown'}`; map `unknown` to `UNKNOWN_ID` and
`current` to a read detail with `expiresAt`.

**Regression scenarios.**
- Positive: a fresh `adviceReadId` returns the read's topic/value/expiry; an
  unknown id returns `UNKNOWN_ID`.
- Negative: a genuinely stale read still returns `STALE_ADVICE`.

---

## MA-114

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (lines
154-193, 701-704).

**What is wrong.** `sell_spot` resolves any fresh signal. Only price signals
are subject-checked and given a multiplier; a basis/HTA signal is accepted, stamped
in the sale memo, and has no effect.

**Why it matters.** The memo can imply the sale was advice-led when the advice
did nothing.

**Fix.** After resolution, if `signal.topic !== 'price'`, return `WRONG_TOPIC`
with the price-topic requirement (or omit it from the memo and say so).

**Regression scenarios.**
- Positive: a basis signal at `sell_spot` -> `WRONG_TOPIC`, no cash moved.
- Negative: a fresh price signal still applies its bounded multiplier.

---

## MA-115

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (lines
278-279, 691-719).

**What is wrong.** The advice multiplier's drift is computed against the raw
market quote `price`, but the multiplier is applied to `baseEffectivePrice`
(the settled quote after grade, standing and certification premium). The +/-1%
cap is therefore not exactly +/-1% of the price it scales.

**Why it matters.** With large grade/standing discounts the realized adjustment
can exceed the nominal 1% relative to the settled basis, weakening the published
bound.

**Fix.** Compute the multiplier against the same `baseEffectivePrice` it
multiplies (pass it into `adviceSalePriceMultiplier`), or persist the quote basis
on the signal and publish it.

**Regression scenarios.**
- Positive: `abs(effectivePrice / baseEffectivePrice - 1) <= capBps/10000` for
  every lot, including discounted grades.
- Negative: no-advice sales are byte-identical, and the server cap still
  overrides a forged signal cap.

---

## MA-116

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState`
(lines 1520-1548).

**What is wrong.** The hub validates `lastPriceSignal` but not each entry of
`deliveredSignals`, does not validate `weatherSignalRequests` at all (ids, caps,
dates), and does not validate `readExpiresAt` on pending requests. A corrupted
persisted entry can pass the hub.

**Why it matters.** Consumers happen to clamp non-finite values, so it is not
exploitable today, but the invariant is incomplete and a future consumer may
trust it.

**Fix.** Iterate `Object.values(info.deliveredSignals ?? {})` through the same
predicate used for `lastPriceSignal`, validate `weatherSignalRequests` with the
pending-request predicate and its 24 cap, and validate `readExpiresAt` when
present.

**Regression scenarios.**
- Positive: a delivered signal with a NaN value or an out-of-range expiry is
  rejected on the next validated tick/load.
- Negative: all signals produced by `advanceAdviceNight` still pass.

---

## MA-117

**Severity: Low. Evidence class: source-verified.**

**Where.** `src/farmbench/tools/registry/info-advice.ts` (lines 499-510);
`src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` (lines 522-525);
`src/farmbench/catalog/data/labour/labour.json` (`owner_operator.max_hours_per_day: 12`).

**What is wrong.** The advice gate hard-codes `16` hours, while the published
owner-operator band (used by other owner-hour tools such as manure application
and perennial work) is `OWNER_OPERATOR_BANDS.maxHoursPerDay`, which the catalog
sets to 12. An agent can buy advice after already working 12-16 owner hours.

**Why it matters.** The tool's capacity rule disagrees with the one catalog
authority, so the "daily" owner limit is neither the published band nor the
seam's actual reset behavior (MA-102).

**Fix.** Import `OWNER_OPERATOR_BANDS` from `src/farmbench/engine/labor.ts` and
use `maxHoursPerDay` in the check and in `limitHours`; keep one published
constant.

**Regression scenarios.**
- Positive: with 12 worked owner hours, the paid read returns `NO_OPERATOR`
  with `limitHours: 12`.
- Negative: with 11.75 hours and a 0.25h read, it succeeds.

---

## Verified resolved since the earlier pass (not re-reported as open)

| Item | Current evidence |
|---|---|
| `sourceId`/`source_id` aliases reach the handler | `src/farmbench/tools/registry/info-advice.ts` lines 247-276; committed test MA-07 lines 341-360 |
| Rejection codes registered (`INVALID_TOPIC`, `UNKNOWN_CROP`, `DUPLICATE_ADVICE_REQUEST`, `STALE_ADVICE`) | `src/farmbench/tools/tool-codes.ts` lines 396, 427, 588, 605 |
| Zero-cost read is not blocked by negative cash | `src/farmbench/tools/registry/info-advice.ts` lines 488-498; `tests/midfixes-contract-advice.test.ts` lines 69-86 |
| Same-day idempotency (subject-scoped key) | `src/farmbench/engine/market-advice.ts` lines 153-162; committed test MA-03 |
| Night delivery and the persisted delivered signal | `src/farmbench/engine/finance-system.ts` line 185; `src/farmbench/engine/market-advice.ts` lines 355-482; committed test MA-02 |
| Basis and HTA signals now reach their contract rails | `src/farmbench/tools/registry/markets.ts` lines 523-586; `src/farmbench/engine/marketing-contracts.ts` lines 726-829; `tests/market-advice-settlement.test.ts` lines 228-276 |

The earlier blanket caveat "basis/HTA/options/supply-shock/buyer-reputation advice
cannot change any settlement" is therefore **partly superseded**: basis and HTA
are wired in current source; options, supply shock, yield and buyer reputation
remain record-only (MA-104).
