# Findings and fixes - `extension_bulletin`

Configuration for every finding: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. No runtime probe was authorized. Severity rubric: **Critical** core-loop blocker, state corruption, harness crash or money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

Counts: **1 Critical, 2 High, 3 Medium, 6 Low**.

---

## EXT-01 - Advice request/read identity omits the subject, so same-day multi-crop reads collide and crash the Night invariant (Critical)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/engine/market-advice.ts#adviceRequestId` (lines 144-150) is `advice:${sourceId}:${topic}:${year}:${day}` with no subject. `#makePendingAdviceRequest` (line 330) uses it for both `id` and `signalRef`. `src/farmbench/engine/info-state.ts#adviceReadId` (lines 228-235) is `advice:${seedToken}:${year}-${day}:${sourceId}:${topic}` with no subject. The handler's dedupe key *does* include the subject for crop-scoped topics (`adviceRequestKey`, lines 153-162; `info-advice.ts` lines 473-480), so a corn price read and a soybean price read on one day are both admitted and both append a pending request with the same `id`. `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` (lines 1491-1496) throws `TypeError('advice collections exceed their caps or repeat ids')` on duplicate pending ids; the hub calls it at Night close (`src/farmbench/engine/state/invariants.ts` line 199), which is the default validation cadence (`src/farmbench/engine/facade.ts#endPhase` lines 329-335). The delivered-signal record keyed by `signalRef` (`advanceAdviceNight` lines 433-446) can then keep only one of the two signals, and `recordAdviceRead` replaces the first read because the read id is identical. `lat.md/marketing-channels.md` line 49 advertises that same-day deduplication distinguishes crops.
- **Impact**: a documented, ordinary comparison (two crops in one day) corrupts the advice state and fails the Night close with a domain `TypeError`; one paid read's signal is silently lost.
- **Exact fix**: include the subject in both identities. In `src/farmbench/engine/market-advice.ts#adviceRequestId`, add an optional `subjectId` and build `advice:${sourceId}:${topic}:${subjectId ?? '*'}:${year}:${day}`; pass `input.subjectId` from `#makePendingAdviceRequest`. In `src/farmbench/engine/info-state.ts#adviceReadId`, add an optional `subjectId` with the same segment and pass `subjectId` from `info-advice.ts` line 616. Add the subject to `AdviceRead` so the observation can distinguish rows.
- **Positive regression** (`tests/unit/entity-readiness/contractors-extension-bulletin.test.ts`, new case): two same-day price reads for `corn` and `soybean` produce two distinct `pendingAdviceRequests[].id`, two distinct `adviceReads[].id`, and `assertStateInvariants(state)` does not throw; after the due Night both `signalRef`s resolve.
- **Negative regression**: repeating the same source/topic/crop/day still returns `DUPLICATE_ADVICE_REQUEST`, charges 0.25 owner-hours once, and leaves the pending list length unchanged.

---

## EXT-02 - The advice owner-hour counter never resets, so the source locks itself out permanently; the cap also disagrees with the farm's 12-hour authority (High)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (lines 165-169) returns `max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`. `#chargeAdviceHours` (lines 172-196) increments both. Only `wellbeing.workedHoursToday` is reset, in `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` at the Night branch (line 423). No code under `src/farmbench` resets `adviceOwnerHoursToday`; `resetAdviceVisitsForYear` (lines 199-211) resets only `adviceVisits`. `src/farmbench/tools/registry/info-advice.ts` line 500 compares against the literal `16`, while the farm's authority is `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS.maxHoursPerDay` = 12 (`src/farmbench/catalog/data/labour/labour.json` line 25). `assertAdviceState` lines 1552-1556 only require the counter to be finite and non-negative.
- **Impact**: after 64 extension reads (16 h / 0.25 h) every advice source returns `NO_OPERATOR` for the rest of the run, including later seasons of the same run; the daily budget the observation advertises is actually a lifetime budget, and the tool uses a looser limit than the farm.
- **Exact fix**: reset `infoNetwork.adviceOwnerHoursToday` to 0 on the day boundary in the same Night pass that resets `wellbeing.workedHoursToday` (`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`), and replace the literal `16` in `src/farmbench/tools/registry/info-advice.ts` line 500 with `OWNER_OPERATOR_BANDS.maxHoursPerDay`; add an invariant bound `adviceOwnerHoursToday <= OWNER_OPERATOR_BANDS.maxHoursPerDay * 2` so corruption fails closed.
- **Positive regression**: after one read (0.25 h) and a Night tick, `adviceOwnerHoursToday` is 0 and the next read succeeds.
- **Negative regression**: many reads within one day still hit the cap and return `NO_OPERATOR` with no state mutation.

---

## EXT-03 - The price-signal multiplier is an optional, reusable, no-downside free option (High)

- **Evidence class**: source-verified (arithmetic source-derived).
- **Evidence**: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` applies `adviceSalePriceMultiplier` only when the caller passes `signalRef` (lines 155-170, 700-720). `src/farmbench/engine/market-advice.ts#adviceBoundedMultiplier` (lines 533-555) clamps `(value - enginePrice)/enginePrice` to ±100 bps. `get_advice {signalRef}` returns `value` before the sale, and `adviceSaleDecision` is a pure read: nothing deletes or marks the delivered signal, so it can be referenced by every eligible sale until its D+6 expiry. Whenever `value > enginePrice` the applied multiplier is in `(1, 1.01]`; the agent can simply omit unfavourable signals, so there is no offsetting loss. The value is a noisy copy of the request-day price with a +0.02 multiplicative bias, not a forecast.
- **Impact**: bounded but real money mint from noise selection: an agent can extract up to 1% per referenced sale repeatedly for a 0.25 h read with no risk. That is economically exploitable and makes the "decision input" a free option rather than priced information.
- **Exact fix**: in `src/farmbench/engine/market-advice.ts`, make the delivered signal one-shot (`consumeAdviceSignal` writes a `consumedSignalRefs` marker read by `adviceSaleDecision`) and make the applied adjustment expectation-neutral by centering the delivered estimate on the delivery-day engine price with a symmetric zero-mean error (remove the `truth*(1+bias)` level term from the multiplier input, or apply the multiplier unconditionally whenever a signal was purchased). In `markets-tool-sell-spot.ts`, refuse a second reference with `ADVICE_SIGNAL_CONSUMED`.
- **Positive regression** (fixed seed): referencing one delivered signal on two sales is refused the second time; across 200 seeded signals the mean applied multiplier is <= 1.
- **Negative regression**: a fresh signal still moves the settled sale inside ±100 bps, and a stale/unknown signal still never settles.

---

## EXT-04 - `accuracy` is documented as a directional hit probability but is only a noise width (Medium)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/engine/info-network.ts` lines 25-26 define accuracy as "Published probability that the source's read is directionally right". The only uses are `spread = 1 - accuracy` in `#adviceObservation` (line 442) and `accuracy - bias` in `#adviceBiasScore` (line 475). No draw, clamp or branch realizes a 0.78 hit rate. At extension's maximum fidelity the read is above truth with probability ~0.541 (stage 3 arithmetic), and the realized error share can reach 26.2% of truth.
- **Impact**: an agent calibrating trust from the published number or the `medium` confidence label over-trusts the read; the number has no outcome semantics.
- **Exact fix**: either (a) implement the documented semantics in `#adviceObservation` with a seeded directional draw whose sign-error probability is `1 - accuracy`, or (b) rename/document `accuracy` as a precision parameter (e.g., `noiseWidth`) and update `AdviceSource`, `AdviceObservation`, `adviceConfidenceLabel` and the docs so no surface promises a hit rate. Option (b) is the minimal honest fix.
- **Positive regression** (if (a)): 1,000 seeded draws at truth 100 produce a directional hit rate inside a binomial band around 0.78.
- **Negative regression**: bias still shifts the mean by `bias`, and the 0.15 band floor still holds.

---

## EXT-05 - Non-market topics stage no delayed decision artifact, so extension's 3-day lag is noise-only for weather and equipment (Medium)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/tools/registry/info-advice.ts` lines 648-681 stage `pending` only when `marketTopic` is true and `weatherPending` only when `source.id === 'paid_weather_service'`. For `extension_bulletin` on `weather`/`heat`/`cold`/`storm`/`frost`/`equipment`, `staged` is `null`: no `dueAt`, no `signalRef`, no `lagDays`/`publishedLagDays` in the result (the lag survives only in `stalenessMultiplier`, line 580). The harvest frost gate reads only `paid_weather_service` reads (`src/farmbench/tools/registry-work-orders.ts` lines 1085-1105). The tool description still says "stage a signal delivered after the published lag" and "only the delayed signal delivered at dueAt is decision-usable".
- **Impact**: an agent paying 0.25 h for an extension weather read receives a provisional value that can never become decision-usable; the advertised lag semantics apply to only part of the source's topic surface. No cash is lost, but the read is partially a dead end.
- **Exact fix**: in `info-advice.ts`, stage a pending request for every source-specific read (not only market topics and not only the paid weather service), or explicitly publish `lagApplies: false`, `delivery: 'none'` and remove the delivery promise from `get_advice`'s description for those topics. If weather signals are meant to gate work, let `createOperationWorkOrder`'s frost check consume any fresh weather read with `minTempC` (source-agnostic) rather than only `paid_weather_service`.
- **Positive regression**: an extension weather read on day D yields a delivered artifact observable at D+3 (or an explicit `delivery: 'none'` in the immediate result).
- **Negative regression**: paid weather service behavior and its frost gate are byte-identical.

---

## EXT-06 - The pending/key lists silently evict the oldest entry after charging, losing a paid or owner-hour request (Medium)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/tools/registry/info-advice.ts` lines 707-714 append the new key/pending and then `.slice(-MAX_PENDING_ADVICE)` (24, `market-advice.ts` line 53); lines 718-722 do the same for `weatherSignalRequests`. The evicted request is never delivered and no notice, refund or field reports it. `recordAdviceRead` similarly drops reads past 16.
- **Impact**: an agent that makes more than 24 reads in a day (reachable because extension is free in cash) spends owner-hours for signals that are silently discarded; a paid read can be the one evicted.
- **Exact fix**: in `info-advice.ts`, refuse a new read when the pending/key list is at `MAX_PENDING_ADVICE` (`CAPACITY_EXCEEDED` with `enablingTool: 'get_advice'` and a "wait for delivery" reason) instead of evicting, or deliver/refund the evicted request. Add an invariant that pending ids and delivered refs stay within their caps.
- **Positive regression**: the 25th same-day pending read is refused and charges no hours.
- **Negative regression**: 24 pending reads still deliver fully.

---

## EXT-07 - `get_advice` argument schemas are untyped, so mistyped arguments are silently ignored (Low)

- **Evidence class**: source-verified + committed-artifact.
- **Evidence**: `src/farmbench/tools/registry/info-advice.ts` lines 247-271 declare every property as `{}` with no `required`; `docs/reference/tools/observe-5.json` confirms it. `src/farmbench/tools/registry-types.ts#stringArgAny` (lines 220-231) returns `''` for a non-string, so `source: 123` becomes the generic report and `topic: 42` becomes `price`.
- **Impact**: a native tool-caller can believe it read a source when it did not, and no validation error corrects it.
- **Exact fix**: in `info-advice.ts`, type the string arguments (`type: 'string'`) and the date arguments (`type: 'integer'`), or drop the unread ones (`action`, `field_id`, `herd_id`, `lot_id`, `machine_id`, `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay`).
- **Positive regression**: `source: 123` returns `VALIDATION_ERROR` at `/source`.
- **Negative regression**: `source: 'extension_bulletin'` and the `source_id` alias still dispatch.

---

## EXT-08 - `coveredBySubscription` and `subscriptionWaiver` are true for a free source with no subscription (Low)

- **Evidence class**: source-verified.
- **Evidence**: `info-advice.ts` lines 371-378 derive `coveredBySubscription` as `advisedVisitCostCents(...) === 0`; line 738 derives `subscriptionWaiver` the same way. For `extension_bulletin` the published cost is already 0, so both are true with an empty subscription list.
- **Impact**: an agent may believe a subscription is active or that extension is subscription-covered, distorting a buy/no-buy subscription decision.
- **Exact fix**: report `coveredBySubscription: source.costCents > 0 && visitCostCents === 0` and add `freeSource: source.costCents === 0`; likewise for `subscriptionWaiver`.
- **Positive regression**: extension with no subscription reports `coveredBySubscription: false`, `freeSource: true`.
- **Negative regression**: `market_analyst` with `market_news` still reports `true`.

---

## EXT-09 - A source-specific read omits lag unless a signal is staged, and `AdviceRead.minTempC` has a paid-weather-only consumer (Low)

- **Evidence class**: source-verified.
- **Evidence**: `lagDays`/`publishedLagDays` live only in the `staged` spread (`info-advice.ts` lines 748-762). `AdviceRead.minTempC` is written for every weather read (`info-state.ts` line 187; `info-advice.ts` lines 623-625) but the only consumer filters `sourceId === 'paid_weather_service'` (`registry-work-orders.ts` line 1090).
- **Impact**: an extension caller cannot see the lag on a non-staged read without calling the generic read or `get_observation`; a persisted field appears meaningful but cannot act.
- **Exact fix**: always publish `lagDays` and `publishedLagDays` in the source-specific result; either document `minTempC` as paid-weather-only or consume fresh weather reads source-agnostically.
- **Positive regression**: an extension weather read returns `lagDays: 3`.
- **Negative regression**: market reads keep their staged `dueAt`.

---

## EXT-10 - The published error scale can be narrower than the maximum realized error at the fidelity floor (Low)

- **Evidence class**: source-derived arithmetic.
- **Evidence**: `info-network.ts#adviceObservation` lines 449-458: max error share is `bias + 1.45*fidelity*spread`; band share is `(bias+spread)*1.5*fidelity`. At fidelity 0.15 these are 0.06785 and 0.054. The interface does say the scale "is not a guaranteed upper bound", but the same doc states `value ± errorBand` cannot algebraically recover truth, which invites reading it as a bound.
- **Impact**: an agent using the band as a credible interval can be off by more than advertised when hardware fidelity is high.
- **Exact fix**: in `#adviceObservation`, fold the lag/staleness term into the band (e.g., multiply by `1 + lagDays*0.15` or use `max(1.45, ...)`), or rename the field `errorScale` and state explicitly that it is not a bound.
- **Positive regression**: a property test over seeds and fidelities asserts `|value - truth| <= errorBand`.
- **Negative regression**: the 0.15 floor and 0.25-bucket rounding remain.

---

## EXT-11 - The 16-read cap is shared across sources, so free reads can evict a paid weather read before the harvest gate uses it (Low)

- **Evidence class**: source-verified.
- **Evidence**: `src/farmbench/engine/info-state.ts#MAX_ADVICE_READS` = 16 and `#recordAdviceRead` keeps the newest 16 regardless of source; the harvest frost gate reads the retained list (`registry-work-orders.ts` lines 1085-1105).
- **Impact**: sixteen extension reads in the three-day frost window can silently remove the paid read that would have gated harvest.
- **Exact fix**: in `#recordAdviceRead`, reserve slots per source or evict by expiry/decision relevance rather than pure insertion order, and publish an eviction notice.
- **Positive regression**: a paid weather read survives 16 subsequent free reads.
- **Negative regression**: the cap stays at 16.

---

## EXT-A1 - The three-day lag is not compared with decision deadlines (Low; historical id preserved)

- **Evidence class**: source-verified (re-derived independently; the prior report's statement is not treated as proof).
- **Evidence**: `info-advice.ts` computes `dueAt` but never compares it with `namedDeadlines`/`DeadlineObservation`; no warning is emitted when the signal lands after a planting/spray/harvest deadline.
- **Impact**: an agent can buy advice whose decision-usable artifact arrives after the decision.
- **Exact fix**: in `info-advice.ts`, after `lagDays` resolves, compare `dueAt` with the nearest named deadline for the topic and publish `lagPastDeadline: true` with the deadline id; add the same row to the pending observation.
- **Positive regression**: a read before a spray window whose due date is after the window returns the warning.
- **Negative regression**: a read with no nearby deadline is unchanged.
