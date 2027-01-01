# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/contractors-24-paid-weather-service.md`.

Evidence class: **source-verified** only. No fixed-seed dispatcher probe was
run. No Critical finding was found (no state corruption, harness crash or
money mint). Severity: Critical > High > Medium > Low.

Resolved items from the earlier pass are not re-reported as open: the paid
source posts its fee once and observably; the paid `frost` topic now reaches a
real harvest gate (`FROST_RISK` with `enablingTool: get_advice`); duplicate
subscription/read and stale-read guards exist; standing is neutral.

---

## PW-01 — High — Heat and cold topics never gate work; the storm gate is a duplicate

**Where:** `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround`,
`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`.

**Evidence.** `weatherAdviceGround` returns `coldIndex`/`coldRisk` and
`heatRisk` (with `ADVICE_HEAT_TRIGGER_C = 32`) in the response and
`topicData`, but no work-order, scheduler or field-work gate reads them.
`rg` finds no consumer of `ADVICE_HEAT_TRIGGER_C` or `coldRisk` outside
`info-advice.ts`. The `storm` branch reads `workWindowGate(state,'outdoor')` on
the purchase day, and `createOperationWorkOrder` only refuses when the caller
passes that `signalRef`; the same order would already be refused by
`workWindowGateForOrder`, so the storm topic adds no decision information.

**Fix (exact).**
1. In `weatherAdviceGround`, keep returning the values; in
   `createOperationWorkOrder` apply the `heat` topic to `operation` in
   `{harvest, spray, plant}` when `observation.value >= ADVICE_HEAT_TRIGGER_C`
   (or a crop-specific threshold), returning a registered work-window code with
   `enablingTool: 'get_advice'`; apply `cold` to frost-tender harvest.
2. For `storm`, either re-derive the verdict at the gate from the current cached
   `workWindowGate(state,'outdoor')` instead of the purchase-day truth, or drop
   the `storm` topic from the advertised work-gate claim.
3. Register any new code in `src/farmbench/tools/tool-codes.ts`.

**Regression scenarios.**
- Positive: on a day the paid `heat` signal reports ≥32 °C, `harvest_field`
  (or the outdoor gate) is refused with the specific heat code and
  `enablingTool: get_advice`; `cold` refuses frost-tender harvest; `storm`
  refuses only when the current cached window is lightning.
- Negative: without a fresh signal, or on a cool/clear day with an old signal,
  the same call succeeds exactly as today; a heat read below the threshold does
  not block.

---

## PW-02 — High — Free `extension_bulletin` / `neighbour_coffee` weather reads stage no decision signal

**Where:** `src/farmbench/tools/registry/info-advice.ts` (`const weatherPending
= weather !== null && source.id === 'paid_weather_service' ? … : null`).

**Evidence.** Only `paid_weather_service` creates a `PendingAdviceRequest` in
`extendedSystems.infoNetwork.weatherSignalRequests`. `extension_bulletin` and
`neighbour_coffee` return a provisional read (`decisionUsable: false`) with no
`signalRef`, no `dueAt`, and no `deliveredSignals` entry. The harvest gate only
reads `deliveredSignals` (or `adviceSignalRef`), so the two free alternatives
can never influence any decision — an economic comparison of the three sources
is therefore impossible.

**Fix (exact).** Stage `weatherSignalRequests` for every source whose
`topic` is a weather topic (already only the weather-topic branch). The
existing fidelity chain (`fidelityMultiplier`) already gives the free sources
their lower precision, so the same cap and gate code work unchanged. If they
are intentionally advisory-only, remove the "alternatives" claim and make the
response explicitly say `decisionUsable: false, decisionGateAvailable: false`.

**Regression scenarios.**
- Positive: an `extension_bulletin` frost read on day D produces a delivered
  signal that the harvest gate consumes at its lower fidelity; the paid source
  still has the tighter band.
- Negative: a `neighbour_coffee` weather read does not create a second signal
  for the same day when the paid source was already read, and does not block a
  harvest unless its own value crosses the threshold.

---

## PW-17 — Medium — 0-day lag is not decision-usable until the Night pass

**Where:** `src/farmbench/tools/registry/info-advice.ts`
(`makePendingAdviceRequest`, `dueAt = addInfoDays(current, lagDays)`),
`src/farmbench/engine/market-advice.ts#advanceAdviceNight`,
`src/farmbench/engine/finance-system.ts:183`.

**Evidence.** With `lagDays: 0` the staged request carries `dueAt == current`,
but the signal is only written to `deliveredSignals` by `advanceAdviceNight` in
the Night finance pass. `adviceSaleDecision` (and therefore
`createOperationWorkOrder`) cannot resolve it on the same day. The response
publishes `decisionUsableAt: current` while an order placed that day cannot
find it.

**Fix (exact).** Either resolve `dueAt <= current` requests at request time
(publish the signal in the same returned state when `lagDays === 0`), or set
`dueAt = addInfoDays(current, 1)` and `lagDays: 1` for the paid source so the
published contract matches delivery.

**Regression scenarios.**
- Positive: a lag-0 paid weather read bought in Morning yields a `signalRef`
  that the same day's `harvest_field` accepts/resolves; `decisionUsableAt`
  matches `observedAt`.
- Negative: a lag-1 source is still not resolvable until its due day; a
  delivered signal from a previous day still resolves.

---

## PW-18 — Medium — 0-owner-hour paid read refused by the 16-hour owner cap

**Where:** `src/farmbench/tools/registry/info-advice.ts` line ~532
(`if (workedHoursToday + source.ownerHours > 16)`).

**Evidence.** `paid_weather_service.ownerHours` is 0, but the guard adds the
absolute `workedHoursToday` (which can reach 24 in
`tools/registry/machinery-logistics.ts` and is bounded by the catalogue's
`max_hours_per_day = 12` elsewhere). A farm that has logged >16 h in a day is
refused `NO_OPERATOR` for a zero-hour weather read. The literal 16 also
disagrees with `OWNER_OPERATOR_BANDS.maxHoursPerDay`.

**Fix (exact).** Short-circuit the guard when `source.ownerHours <= 0`
(`if (source.ownerHours > 0 && workedHoursToday + source.ownerHours > 16)`)
and replace the literal 16 with `OWNER_OPERATOR_BANDS.maxHoursPerDay`.

**Regression scenarios.**
- Positive: an owner at 17 h can still buy the 0-owner-hour weather read; no
  `NO_OPERATOR`.
- Negative: a 1-owner-hour source is still refused `NO_OPERATOR` at 16 h, and
  `workedHoursToday` is not incremented by a 0-hour read.

---

## PW-19 — Medium — Published `frostGate` disagrees with the harvest gate

**Where:** `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround`
(frost branch) vs `src/farmbench/tools/registry-work-orders.ts`
(`frostHarvestGate({cropId: field.cropStand.cropId, forecastMinC:
signal.observation.value, …})`).

**Evidence.** The response's `topicData.frostGate` is computed from the
unperturbed `forecast.point.tMinC` and from the first field with a crop stand,
while the actual gate runs on the fidelity-scaled/noisy `observation.value`
for the field being harvested. An agent that trusts `frostGate: false` can be
refused by the real gate (and vice versa), and the boolean is for the wrong
crop when a farm has several fields.

**Fix (exact).** Compute `frostGate` from `observation.value` after
`adviceObservation`, or delete the derived boolean and let the agent use the
gate itself. Accept `field_id` from the request (the schema already lists
`field_id`) and resolve `frostBufferC(field)` and the crop id for that field.

**Regression scenarios.**
- Positive: the read's `frostGate` equals the `FROST_RISK` verdict the same
  field's harvest booking returns, for a given seed/value; a `field_id` selects
  that field's crop and buffer.
- Negative: a different field's crop/threshold does not change this field's
  published verdict, and an observation above the threshold reports false.

---

## PW-20 — Medium — A `storm: true` signal keeps blocking for 3 days

**Where:** `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround`
(`storm`), `src/farmbench/tools/registry-work-orders.ts` (storm check).

**Evidence.** The `storm` truth is the purchase-day cached lightning window,
while the delivered signal lives for `dueAt + 3` days
(`signalExpiry`, `info-state.ts#addInfoDays`). `createOperationWorkOrder` tests
`topicData.storm` whenever the caller passes that ref, with no date check
against the current day. A one-day lightning window on the purchase day
therefore blocks work on days 1–3 even when the current cached window is
clear.

**Fix (exact).** Store the signal's observed day and require it to equal the
current day for the storm branch, or have the storm branch call
`workWindowGateForOrder(state, operation)` with the current cached window
instead of the stored boolean.

**Regression scenarios.**
- Positive: on a clear day with a two-day-old `storm: true` ref, the harvest is
  not refused (`LIGHTNING_WINDOW` absent).
- Negative: on a lightning day with a fresh same-day storm signal and ref, the
  refusal still happens.

---

## PW-21 — Low — The 24-entry dedupe ring allows a same-day re-bill

**Where:** `src/farmbench/tools/registry/info-advice.ts` (`adviceRequestKeys:
[...keys, requestKey].slice(-MAX_PENDING_ADVICE)`).

**Evidence.** `MAX_PENDING_ADVICE = 24`. After 24 distinct
source/topic/date keys, the first key is evicted, so the same
source/topic/day can be requested again and billed again.

**Fix (exact).** Keep a separate unbounded-for-the-day (but still bounded by
the small cross-product of source × topic) seen-key set, or check
`info.adviceReads.some(read => read.observedAt == current && read.sourceId ==
source.id && read.topic == topic && read.subjectId == …)` in addition to the
ring. Do not evict current-day keys.

**Regression scenarios.**
- Positive: after 25 distinct reads in one day, re-requesting the first
  source/topic still returns `DUPLICATE_ADVICE_REQUEST` and posts no ledger
  entry.
- Negative: a new crop-year day or a new topic is still billable once.

---

## PW-22 — Low — `get_advice` schema declares keys the handler ignores

**Where:** `src/farmbench/tools/registry/info-advice.ts` (`inputSchema`)
and the handler's `asRecord` reads.

**Evidence.** The closed schema advertises `herd_id`, `lot_id`, `machine_id`,
`order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay`,
`field_id`; the handler reads only `adviceReadId`/`read_id`, `signalRef`,
`source`/`sourceId`/`source_id`, `topic`, `crop_id`. No `ignoredArgs` echo is
returned. This violates the ignored-argument policy in
`lat.md/tool-domains.md`.

**Fix (exact).** Narrow `inputSchema.properties` to the keys the handler
reads (plus `field_id` once PW-19 is implemented) or echo any supplied-but-
unused key in an `ignoredArgs` field. Keep `source`/`sourceId`/`source_id`,
`adviceReadId`/`read_id` and `signalRef` advertised.

**Regression scenarios.**
- Positive: a call with `herd_id` either fails validation (`VALIDATION_ERROR`
  at `/herd_id`) or returns `ignoredArgs: { herd_id: … }`.
- Negative: `signalRef`, `adviceReadId`, `source`, `sourceId`, `source_id`,
  `topic` and `crop_id` remain accepted by the exported schema.

---

## PW-23 — Low — Committed PWS-03 acceptance test targets the superseded gate path

**Where:** `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`
(PWS-03 describe block).

**Evidence.** The test seeds `extendedSystems.infoNetwork.adviceReads` and
asserts `dataOf(result)['adviceReadId']` from `createOperationWorkOrder`.
Current source gates on `deliveredSignals` and returns `signalRef` / `sourceId`
(not `adviceReadId`). The test is committed-artifact drift, not proof of the
current gate; if run it would not exercise the live path.

**Fix (exact).** Update the test to stage a delivered signal in
`deliveredSignals` and assert `signalRef`/`sourceId` (and keep a separate case
for a stale delivered signal).

**Regression scenarios.**
- Positive: the updated PWS-03 test passes against the live
  `deliveredSignals` gate.
- Negative: an expired delivered signal does not refuse harvest.

---

## Informational: standing is explicitly neutral

`get_advice` always returns `standingEffect: 'none'`; neither `get_advice` nor
`subscribe` reads or writes a reputation band. The `standing`/`standingWeight`
fields in the free report are `advisorAdvice`'s farm-finance self-rating, not a
counterparty reputation, and they do not price or gate advice. No free
alternative carries a paid-service reputation bonus. This is a documented
standing-neutral relationship, not a defect.

## Not re-reported as open

- Fee posting, single-post settlement and NAV impact (verified, 10).
- `FROST_RISK` harvest refusal from a fresh paid frost signal (verified, 02/07).
- Stale read/signal rejection and duplicate same-day request rejection (verified, 03/04/08).
- Zero-cost cash gate (verified, 08).
- Subscription idempotency and cancellation without refund (verified, 05/08).


---

## Implementation status (2026-12-31)

All findings below are **Implemented and verified** (no Blocked items). Every
fix is exercised by a targeted regression in
`tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| PW-01 | High | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (`createOperationWorkOrder` — `HEAT_RISK` for harvest/spray/plant at `ADVICE_HEAT_TRIGGER_C`, `COLD_RISK` for frost-tender harvest at `ADVICE_COLD_TRIGGER_C`); `src/farmbench/engine/market-advice.ts` (`ADVICE_HEAT_TRIGGER_C`, `ADVICE_COLD_TRIGGER_C`); `src/farmbench/tools/tool-codes.ts` (`HEAT_RISK`, `COLD_RISK`) | `contractors-paid-weather-service.test.ts` → `PW-01 heat and cold gate work` (2 tests, pass) |
| PW-02 | High | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` (every weather source stages `weatherSignalRequests`; frozen free-source signal test added) | `PW-02 free weather sources stage decision signals` (pass); existing PWS-01 free-fidelity test (pass) |
| PW-17 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts` (`deliverDueAdvice`, `advanceAdviceNight` calls it); `src/farmbench/tools/registry/info-advice.ts` (zero-lag delivery at request time) | `PW-17 zero-lag paid weather is decision-usable the same day` (pass); `market-advice-settlement.test.ts` updated and green |
| PW-18 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` (owner-hours guard short-circuited when `source.ownerHours <= 0`; remaining use of `ADVICE_OWNER_HOURS_PER_DAY`) | `PW-18 a zero-owner-hour read ignores the owner-hours cap` (pass) |
| PW-19 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` (`field_id`/`fieldId` resolution; `publishedWeatherTopicData` uses observation value + field pocket offset − error band + `frostBufferC`; `weatherAdviceGround` field-scoped crop) | `PW-19 published frostGate matches the harvest gate` (pass) |
| PW-20 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (storm gate requires `observedAt` on the current crop-year day; scans fresh delivered signals) | `PW-20 storm signal gates only its observed day` (pass) |
| PW-21 | Low | Implemented and verified | `src/farmbench/engine/market-advice.ts` (`MAX_ADVICE_DEDUPE_KEYS`); `src/farmbench/tools/registry/info-advice.ts` (day-scoped filter handles both key formats, extra retained-read dedupe); `src/farmbench/engine/state/invariants-extra.ts` (cap updated) | `PW-21 same-day dedupe survives more than 24 keys` (pass) |
| PW-22 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` (`ignoredArgs` echo for supplied-but-unread keys; schema still accepts legacy keys) | `PW-22 ignored keys are echoed` (pass); `midfixes-contract-advice` and schema fuzz tests green |
| PW-23 | Low | Implemented and verified | `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` (PWS-03 already targets `deliveredSignals` / `FROST_RISK` / `signalRef` / `enablingTool`) | PWS-03 tests pass against live gate |

### Intentional behaviour changes

- Lag-0 advice reads (paid weather, dealer equipment, and subscription-shortened
  sources) are delivered in the same response (`deliverDueAdvice`), so their
  `signalRef` resolves on the read day instead of only after the next Night
  pass. A stale test in `contractors-extension-bulletin.test.ts` that asserted
  the old "not usable on read day" contract was updated; the settlement test
  was aligned to the same contract.
- `get_advice` now echoes supplied but unread argument keys in `ignoredArgs`
  rather than accepting them silently.
- Heat/cold topic text in the tool description and the `advisoryOnly` echo on
  the work-order `adviceSignal` now reflect that those reads gate work.
- `lat.md/information-programs.md` and `lat.md/marketing-channels.md` gained
  the new gate/delivery contract; `lat check` shows only pre-existing unrelated
  diagnostics (no new warnings from these files).
