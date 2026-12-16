# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain or a probe. No runtime probe was run; all findings are source-verified.

## F1 — CRITICAL: the raw run seed is disclosed in every advice read id

- Where: `src/farmbench/engine/info-state.ts#adviceReadId` returns `` `advice:${seed}:${year}-${day}:${sourceId}:${topic}` ``.
- Chain: `src/farmbench/runner/dispatcher.ts#invokeTool` builds `ToolContext.seed = session.run.seed` (line ~1543) → `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` builds `read.id` (line ~616) and returns `adviceReadId: read.id` (line ~763) → `recordAdviceRead` persists it → `src/farmbench/engine/observe.ts#buildObservation` republishes it in `info.adviceReads[].id`.
- Why it matters: the run seed is the key to every seeded stream (`src/farmbench/core/rng.ts#uniform` is a pure function of seed/stream/day/phase/index). An agent holding it can predict weather, market closes and hidden draws; season disclosure gates treat the seed as secret (`src/farmbench/engine/season-seed.ts#commitSeasonSeed`).
- Fix: stop embedding the raw seed. Use a per-run opaque salt or a one-way tag, e.g. `advice:${sha256HexUtf8(seed).slice(0, 8)}:...`, or key the id on `(year, day, sourceId, topic)` alone since reads are run-local. Keep `adviceReadId` deterministic for a given run so dedupe and alerts still work.

## F2 — HIGH: shared advice noise coordinate enables exact hidden-truth recovery

- Where: `src/farmbench/tools/registry/info-advice.ts` noise draw: `uniform(seed, 'advice', day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)` (lines ~581–597). `src/farmbench/core/rng.ts#rngPhaseCoordinate` encodes only `[yearIndex, phase, entityType, entityId]`; the topic and subject are absent and the index is constant.
- Anchor: `info-advice.ts#weatherAdviceGround` sets `truth = forecast.point.tMinC` for `weather`/`cold`/`frost` (or the 0/1 storm truth) and `#publishedForecast` leaves `point` untouched, while the response publishes `forecast: published` (line ~799) and `storm` in `topicData`.
- Why it matters: with `truth` known, `u = (value/truth - 1 - bias)/(spread * fidelity * staleness)` is computable from published fields (`observationFidelity`, `lagDays`), and the next topic read from the same source in the same phase/day reuses the same `u`, so `truth2 = value2/(1 + bias + u*spread*fidelity2*staleness2)` recovers hidden state such as the farm-wide yield truth or the day's true `tMaxC`.
- Fix: make the draw topic- and subject-specific, e.g. `rngPhaseCoordinate(yearIndex, phase, 'advice', `${source.id}:${topic}:${subjectId ?? ''}`)`; and derive every published `topicData`/`forecast` field from the observed value rather than from `truth`, so no read publishes its own truth input.

## F3 — MEDIUM: the frost harvest gate trusts a provisional, non-decision-usable read

- Where: `src/farmbench/tools/registry-work-orders.ts` (lines ~682–700) finds a `paid_weather_service` `AdviceRead` with `minTempC` in `activeAdviceReads` and refuses harvest with `FROST_RISK`.
- Chain: `info-advice.ts` writes that read on the immediate call and returns `decisionUsable: false` (line ~744); `information-programs.md` and the tool description say only the delayed signal is decision-usable.
- Fix: gate on the delivered frost signal (`deliveredSignals`) with its `signalExpiry`, or, if the immediate read is intentionally the authority, publish `decisionUsable: true` for weather reads and document that.

## F4 — MEDIUM: heat advice is advisory-only although the docs promise a consumed signal

- Where: `src/farmbench/tools/registry-work-orders.ts` (lines ~630–640) sets `advisoryOnly: topic === 'heat'` and `heatRisk`, and only `topic === 'storm' && value >= 1` returns `LIGHTNING_WINDOW` (line ~636–650).
- Docs: `info-advice.ts` description says "paid weather reads stage a decision-usable storm/heat/frost signal consumed by the work-order gate"; `information-programs.md#Advice and rumours` repeats the claim.
- Fix: either enforce heat through the existing work-order heat gate (return a blocking code with an enabling tool) or amend the description and doc to say only storm is enforced and heat is advisory.

## F5 — LOW: paid advice can be silently evicted by bounded collections

- Where: `src/farmbench/tools/registry/info-advice.ts` lines ~707–722 (`slice(-MAX_PENDING_ADVICE)` for request keys and pending requests) and `src/farmbench/engine/market-advice.ts` lines ~439–446 (`slice(-MAX_DELIVERED_ADVICE_SIGNALS)`).
- Why it matters: cash was already debited and a read retained, but the staged signal or a delivered signal disappears without a notice; a 24-read cap is reachable in three days of lag.
- Fix: refuse a new paid read (with `MAX_PENDING_ADVICE` / enabling tool) when the pending or delivered list is full, or evict oldest with a persisted notice naming the lost `signalRef`.

## F6 — LOW: error-band documentation disagrees between the state seam and the observation contract

- Where: `src/farmbench/engine/info-state.ts` `AdviceRead.errorBand` says "published upper bound on plausible error" (line ~181); `src/farmbench/engine/info-network.ts#AdviceObservation.errorBand` says "Coarse published error scale ... not an error bound" (line ~414).
- Fix: state one contract; the band is a published scale, not a bound, so correct the `AdviceRead` comment.

## Suspected seam verdict

`adviceObservation` does not "strip the hidden-truth field": it never carries truth at all. The withholding is honest at that function; the leaks are the seed-bearing id (F1) and the shared noise draw with a republished truth anchor (F2).
