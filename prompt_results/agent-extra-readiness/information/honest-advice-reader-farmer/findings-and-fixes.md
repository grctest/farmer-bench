# Findings and fixes — honest-advice-reader re-run

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. **No tests and no fixed-seed `--seed 1` dispatcher probe were run** (operator constraint); runtime behavior was not re-probed, so all findings are source-verified static evidence. Counts: **1 CRITICAL, 2 MEDIUM, 3 LOW** (six current findings); one prior finding resolved.

---

## F2 — CRITICAL: shared advice noise coordinate lets an agent recover concealed truth

- **Where:** `src/farmbench/tools/registry/info-advice.ts` noise draw at `info-advice.ts:581–597`:
  `uniform(seed, 'advice', state.clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)`.
  `src/farmbench/core/rng.ts#rngPhaseCoordinate` (`rng.ts:110–123`) encodes only `[yearIndex, phase, entityType, entityId]` — topic and subject are absent and the index is the constant `0`.
- **Anchor:** `info-advice.ts#weatherAdviceGround` sets `truth = forecast.point.tMinC` for `weather`/`cold`/`frost` (`info-advice.ts:128–152`) and `truth = 1/0` for `storm` (`info-advice.ts:110–121`). `info-advice.ts#publishedForecast` (`187–211`) leaves `point` untouched; the response publishes `forecast` (`799`) and `AdviceRead.minTempC = forecast.point.tMinC` (`623–625`). Concealed targets: `dailyWeather(...).tMaxC` for `heat` (`122–127`) and `sum(cumulativeQuality * acres)` for `yield` (`market-advice.ts#adviceTopicTruth:244–252`).
- **Live-caller chain:** `dispatcher.ts#invokeToolCore` → `get_advice.invoke` → noise draw → `core/rng.ts#rngPhaseCoordinate`/`#drawUniform`; `adviceObservation` (`info-advice.ts:598`, `market-advice.ts:381`); response `forecast`/`minTempC`/`observationFidelity`/`lagDays` (`info-advice.ts:751, 773, 795, 799`).
- **Why it matters:** from one topic whose truth is published the agent solves the shared draw `u`, then from a second same-source topic read in the same phase/day solves that topic's concealed truth via `truth2 = value2/(1+bias+u*spread*fidelity2*staleness2)`. This defeats the benchmark's core promise that paid advice cannot reveal ground truth for free; it is reachable from the first paid read of a season.
- **Exact fix:** in `info-advice.ts:581–597`, make the draw topic- and subject-specific, e.g.
  `rngPhaseCoordinate(yearIndex, phase, 'advice', \`${source.id}:${topic}:${subjectId ?? ''}\`)`
  (pass `subjectId`, already computed at `info-advice.ts:459`, into the coordinate); optionally vary the index by topic. Additionally, derive *every* published `topicData`/`forecast` field from the observed/noisy value rather than `truth` — at minimum tighten or omit `forecast.point` and `minTempC` on paid reads so no read publishes its own exact truth input. Add a source-level comment tying the coordinate to the `MIN_ADVICE_ERROR_BAND_MULTIPLIER` guarantee (`info-network.ts:395–402`).

---

## F3 — MEDIUM: frost harvest gate trusts a provisional, non-decision-usable read

- **Where:** `src/farmbench/tools/registry-work-orders.ts:1075–1106` finds a `paid_weather_service` `AdviceRead` with `minTempC` in `activeAdviceReads` and returns `FROST_RISK`.
- **Chain:** `info-advice.ts:615–627` writes that read on the immediate call and returns `decisionUsable: false` (`info-advice.ts:744`); the doc and tool description (`info-advice.ts:273`, `lat.md/information-programs.md#Advice and rumours`) say only the delayed signal is decision-usable. The read's `minTempC` is the raw forecast point, not a delivered noisy signal.
- **Why it matters:** hidden truth can block a real state-changing action through a source the agent was told not to rely on; the gate's basis is not inspectable from the decision-usable surface.
- **Exact fix:** gate on the delivered frost signal from `adviceSaleDecision`/`adviceSignalView` (topic `frost`, checking `signalExpiry`), not on `activeAdviceReads`. If the immediate read is intentionally the authority, set `decisionUsable: true` for weather reads in `info-advice.ts:744` and update `info-advice.ts:273` and `information-programs.md` to match.

---

## F4 — MEDIUM: heat advice is advisory-only although docs claim it is consumed

- **Where:** `src/farmbench/tools/registry-work-orders.ts:1014–1040` sets `advisoryOnly: weatherSignal.topic === 'heat'` and computes `heatRisk`, but only `topic === 'storm' && value >= 1` returns a blocking code (`LIGHTNING_WINDOW`, `registry-work-orders.ts:1041–1057`).
- **Docs:** `info-advice.ts:273` says "paid weather reads stage a decision-usable storm/heat/frost signal consumed by the work-order gate"; `lat.md/information-programs.md#Advice and rumours` repeats it.
- **Why it matters:** a documented, paid, decision-usable signal is a no-op for heat — an advisory seam that misleads the agent about what the tool can enforce.
- **Exact fix:** either add a heat branch in `registry-work-orders.ts` that returns a blocking result with an enabling tool when `heatRisk` is true, or amend `info-advice.ts:273` and `information-programs.md` to state that only `storm` is enforced and `heat` is advisory-only.

---

## F5 — LOW: paid advice records evict silently after cash was charged

- **Where:** `src/farmbench/tools/registry/info-advice.ts:707–722` trims `adviceRequestKeys`, `pendingAdviceRequests`, `weatherSignalRequests` with `.slice(-MAX_PENDING_ADVICE)`; `src/farmbench/engine/market-advice.ts#advanceAdviceNight` trims `deliveredSignals` with `.slice(-MAX_DELIVERED_ADVICE_SIGNALS)` (`market-advice.ts:439–446`). Limits are 24 (`market-advice.ts:53–55`).
- **Why it matters:** a paid read can be charged (`postLedgerEntry`, `info-advice.ts:628–647`) and hours spent, yet its staged/delivered signal disappears with no notice naming the lost `signalRef`. A 365-day run with 2–3 day lags can reach 24 in three days.
- **Exact fix:** refuse the new paid read with a `MAX_PENDING_ADVICE` result (and enabling tool) when a collection is full, or emit a persisted notice carrying the evicted `signalRef` before slicing so the agent can re-buy deliberately.

---

## F6 — LOW: error-band documentation contradicts the observation contract

- **Where:** `src/farmbench/engine/info-state.ts#AdviceRead.errorBand` comment says "Fidelity-scaled published upper bound on plausible error" (`info-state.ts:182`); `src/farmbench/engine/info-network.ts#AdviceObservation.errorBand` says "Coarse published error scale ... not an error bound" (`info-network.ts:414–415`).
- **Why it matters:** an agent may treat the band as a guaranteed bound and make an unsafe decision; the two live contracts disagree.
- **Exact fix:** change the `info-state.ts:182` comment to "Coarse published error scale (not a guaranteed upper bound)" to match `info-network.ts:414–415` and `lat.md/information-programs.md#Advice and rumours`.

---

## F7 — LOW: a docs-named helper has no live caller

- **Where:** `src/farmbench/engine/info-network.ts#rumourTruthRate` is a `@deprecated` alias of `clampRumourDraw` (`info-network.ts:156–157`). Repo-wide call-site search finds no invocation; only public re-exports (`public/engine.ts:782`, `public/engine-misc.ts:94`).
- **Docs:** `lat.md/information-programs.md#Advice and rumours` still describes it as the function that "sets truth frequency", which no longer matches its behavior (a 0..1 clamp used only by `rumourItem`, `info-network.ts:246`).
- **Why it matters:** recorded because the prompt requires flagging a published, docs-named helper with no live caller. It does **not** itself disclose truth. All other docs-named advice helpers have live callers (`adviceQualityMultiplier` → `info-advice.ts:566`/`quote.ts:73`; `adjustedRiskRate` → `info-advice.ts:567`; `attendEvent` → `registry/info-events.ts:87`; `seededBriefingRumours` → `registry/observe.ts:351`; `townBoardRumours` → `src/_elysia/app/src/sessions/observation.ts:3790`; `adviceAlerts` → `info-advice.ts:407,765`/`observe-alerts.ts:3057`).
- **Exact fix:** update `information-programs.md#Advice and rumours` to name `clampRumourDraw` (the live clamp) and either remove the alias or mark it clearly as a deprecated compatibility re-export in the doc.

---

## Resolved since prior audit

- **F1 (was CRITICAL) — raw run seed disclosed in every advice read id: RESOLVED.** Prior lead: `adviceReadId` returned `` `advice:${seed}:${year}-${day}:${sourceId}:${topic}` ``. Current source: `src/farmbench/engine/info-state.ts:228–235` returns `` `advice:${adviceSeedToken(seed)}:${year}-${day}:${sourceId}:${topic}` ``, where `adviceSeedToken` (`info-state.ts:220–225`) is `canonicalHash({domain:'farmbench-advice-seed-token-v1', seed})` and `canonicalHash` is SHA-256 (`core/canonical.ts:68–85`, `sha256HexUtf8:82–85`). The id is one-way and run-stable, so dedupe, alerts and the work-order `adviceReadId` reference still function without publishing the seed. Residual caveat (not re-ranked): brute force is possible only if an agent already knows the domain constant *and* that seeds are low-entropy integers — neither is observable through the tool surface.
- **F2–F6: NOT resolved.** Verified line-by-line against current source; the noise coordinate, truth anchor, frost/heat gates, eviction slices and error-band comment are unchanged. **F7 is newly recorded** from the prompt's "helper with no caller" check.

## Suspected seam verdict

`adviceObservation` does not "strip the hidden-truth field" — it never carries `truth` or the noise draw at all, and its band is derived only from published parameters. The withholding is honest *at that function*. The guard is nevertheless leaky because (a) the tool layer republishes an exact truth anchor for weather topics and (b) `info-advice.ts` reuses one source/day/phase noise draw across topics, making the concealed truth of any second topic algebraically recoverable (F2). The fix must address the draw coordinate and the truth-bearing published fields together; narrowing `errorBand` alone is insufficient.
