# Findings and fixes — advice-rumour-price-signal farmer

Severity-ranked; **source-verified** with live-caller chains. No probes
claimed (operator override). + = proposed new regression, − = preserve.

## F-08-1 — High — Price signal is corn-grounded but applied to any crop

- **Evidence.** Truth: `engine/market-advice.ts:238,299#adviceTopicTruth`
  default = corn `marketPrice`; tool mirror
  `tools/registry/info-advice.ts:492`. Consumption:
  `markets-tool-sell-spot.ts:628-635` applies
  `adviceSalePriceMultiplier(signal, price)` where `price` is the *lot crop's*
  quote (`:242-251`) — `signal.subjectId` (`'corn'`) is never compared.
  Drift formula `market-advice.ts:527-529` caps at ±100 bps, so soybeans
  (~1200¢) on a corn (~500¢) signal always settle −1%, cheap crops always +1%.
- **Fix.** Ground price topics per subject: accept `subjectId`/`cropId` in
  `get_advice` (schema already carries `crop_id`, `info-advice.ts:258`),
  thread it through `makePendingAdviceRequest` → `adviceTopicTruth(state,
  topic, subjectId)`; in `sell_spot`, reject/ignore (price-multiplier 1
  with explicit code) signals whose `subjectId` ≠ lot crop. Same check in
  `adviceHtaDecision` vs contract crop.
- **Proposed regression.** + test: soybean price signal ⇒ soybean drift
  computed vs soybean close (not forced −1%); corn signal on soybean lot ⇒
  rejected/no adjustment. − corn-on-corn sales unchanged.

## F-08-2 — High — Briefing rumours carry no claim payload

- **Evidence.** `engine/info-network.ts:186-201#RumourItem` has no
  text/value/direction/subject; `seededBriefingRumours:258` emits trust
  metadata only; live emission `tools/registry/observe.ts:346`. A price
  rumour cannot inform timing (04).
- **Fix.** Add a grounded claim to `RumourItem` for price/yield/queue tags:
  e.g. price ⇒ `{subjectId, claimedCentsPerBu ± band}` derived from the
  current close perturbed by the seeded draw scaled by `(1−reliability)`;
  yield ⇒ banded estimate vs field truth aggregate. Keep `stateChange:
  false` and publish reliability beside the claim. Update
  `tools/registry/observe.ts` emission (single `seededBriefingRumours`
  call, engine claim-lag draw) and lat `information-programs#Advice and
  rumours`.
- **Proposed regression.** + test: briefing contains 7 rumours, price item
  has numeric subject claim, `stale` consistent with claimDay; − no state
  mutation from rumour emission (hash check).

## F-08-3 — Medium — Outlet parity: only `sell_spot` + `price_hta`; basis rail dead

- **Evidence.** `signalRef` readers (grep `tools/registry/`): `sell_spot`
  (`markets-tool-sell-spot.ts:149`), `price_hta` (`markets.ts:533`),
  `get_advice` readback. `adviceBasisLockDecision`
  (`engine/market-advice.ts:641`) has no production caller despite
  `info-advice.ts:272` advertising it. Basis-topic signals are purchasable
  (`adviceTopicTruth` basis branch `:248`) and deliverable, then stranded.
- **Fix.** Wire basis: in `sign_marketing_contract` (`markets.ts:388`) for
  `type:'basis'`, accept `signalRef` and apply `adviceBasisLockDecision`
  (bounded `appliedValue`, stale/wrong-topic fails pre-write, mirroring
  `priceHtaContract:739-776`). Optionally accept `signalRef` on
  `sell_direct`/`settle_elevator` with the same capped multiplier. Or remove
  the basis topic + description claim.
- **Proposed regression.** + test: fresh basis signal locks bounded basis
  on signing; stale ref fails with state unchanged. − no-ref signing
  byte-identical.

## F-08-4 — Medium — Any source (incl. free neighbour) can buy the sale-moving price signal

- **Evidence.** `tools/registry/info-advice.ts:613-625` stages pending
  market signals for every source; fee is the source's `costCents`
  (neighbour 0¢, `info-network.ts:55-63`) vs analyst 50000¢ at accuracy
  .60 vs .55 (`:115-123`). The ±1% sale effect is identical either way.
- **Impact.** The published accuracy ladder is economically flat: the
  cheapest route to the only money-moving signal is free.
- **Fix.** Gate topics by source kind: `price`/`basis`/`hta`/`options`
  require analyst (or paid) sources; free sources get provisional reads
  only (`decisionUsable:false`, no pending staging). Document in
  `get_advice` description.
- **Proposed regression.** + test: neighbour price request returns read
  with no `signalRef`/pending staging; analyst request stages. − weather/
  equipment topics unchanged for all sources.

## F-08-5 — Low — Lag is delivery delay; delivered truth re-grounded fresh at Night

- **Evidence.** `advanceAdviceNight:361-375` recomputes
  `adviceTopicTruth(state)` at delivery with request-time noise; weather
  pending captures `groundedValue` at request (`info-advice.ts:638`),
  price topics don't.
- **Fix.** Either capture grounded truth at request for price topics
  (same `groundedValue` mechanism) so lag = true staleness, or relabel
  lat/tool wording: "delivered after lag, valued at delivery close."
- **Proposed regression.** + test: price moves between request and due ⇒
  delivered observation centres on request-day truth (if staleness chosen)
  — pin whichever semantics is chosen. − delay/dedupe/freshness unchanged.

## F-08-6 — Low — Advice accuracy never scored; observation gate hides lone signals

- **Evidence.** No Night pass compares delivered signals to realized
  outcomes (grep: `advanceAdviceNight` only delivers); lat
  `validity.md:37` keeps `market-analyst-accuracy/bias` as open blockers.
  Observation `adviceSignal` appears only when plan/forecasts exist
  (`observe-views.ts:1461`).
- **Fix.** (a) Score delivered price signals at expiry against the close
  (persist bounded outcomes on the info seam; surface in
  `get_value_of_information`). (b) Emit the marketing/advice slice when
  `lastPriceSignal` exists regardless of plan/forecasts.
- **Proposed regression.** + tests for both; − runs without signals
  byte-identical.

## Verified-good

Published source table with load-bearing accuracy/bias/cost/lag (02);
truth-hiding coarse error bands (03); Night delivery wiring (05);
forged/stale signal rejection pre-cash and caller-price rejection (07);
±1% capped, memo-audited settlement effect (06/08).
