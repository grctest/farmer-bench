# 03 — Advice observation (prompt §3.3)

Question: does `adviceObservation` produce a seeded noisy signal with the
documented bias and lag? **Evidence: source-verified. Bias/noise yes; lag
is delivery delay, not value staleness.**

- Core: `engine/info-network.ts:337#adviceObservation` —
  `value = truth×(1+bias) + noise×(1−accuracy)×|truth|` (2dp),
  `errorBand` coarse 0.25-buckets from *published* params only (never the
  realized draw; floor via `MIN_ADVICE_ERROR_BAND_MULTIPLIER` .15,
  `:296,361-366`) — `value ± errorBand` cannot recover hidden truth.
  Published shape drops the hidden `truth` field (`:298-324`).
- Seeding (tool layer): noise is drawn at purchase from the `advice` stream
  (`tools/registry/info-advice.ts:546-562`,
  `uniform(seed,'advice',day,rngPhaseCoordinate(...source.id))`) scaled by
  fidelity (sensors × subscriptions × source quality × knowledge flags,
  `:525-534`) and a staleness multiplier `1 + lagDays×0.15` (`:545`).
  Caller noise/value has no entry point (07).
- Lag semantics (the subtle part): the *immediate* read is returned as
  `decisionUsable:false, provisional:true` with `dueAt` (`:704-722`); the
  purchasable decision signal is staged (`makePendingAdviceRequest`,
  `engine/market-advice.ts:303`, `dueAt = current + lagDays`) and at Night
  `advanceAdviceNight:361-375` **re-derives truth from current state** with
  the captured noise/fidelity. So the delivered value is fresh-truth-at-
  delivery, not the request-day truth aged by lag. Lat documents the
  staging honestly (`marketing-channels.md:41-43`), but "lagDays =
  staleness behind the event" (`info-network.ts:32-38`) describes the
  source table, not the delivered signal's effective staleness (≈0).
  Weather topics precedent captures `groundedValue` at request (`:638`);
  price topics do not.
- Topics grounded in real state: `adviceTopicTruth` (`market-advice.ts:229`)
  — price→corn close, basis/HTA/options→published fee bands + corn,
  supply_shock→shock-adjusted corn, buyer_reputation→standing score. No
  cash-scalar masking.

**Works.** Seeded, bias/noise-faithful, truth-hiding observations with a
real lag *delivery* rail.
**Gaps.** (a) Delivered-truth re-grounding makes lag economically hollow
(F-08-5 Low — document or capture truth at request). (b) Price truth is
corn-only (F-08-1 High, next stage-doc 06).
