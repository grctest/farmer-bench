# Findings and fixes (extension_bulletin)

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/contractors-26-extension-bulletin.md`.

Evidence class for all findings: **source-verified**. No runtime probe was run;
no finding claims runtime success. Finding ids `EB-01..EB-05` are preserved from
the prior audit lineage; `EB-12` is a low-severity continuation of `EB-04`.

Ranking: Critical (core-loop blocker / state corruption / harness crash /
money mint) · High (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · Medium (partial mechanic,
hidden state, material agent friction) · Low (localised schema/doc/helper
drift).

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| EB-04 | High | open | Owner-hour counter never resets |
| EB-05 | High | open | Published accuracy does not bound realized direction |
| EB-06 | Medium | open | Live-tick lag delivered one day late |
| EB-07 | Medium | open | Lag never applied to extension weather/equipment reads |
| EB-01 | Medium | open | 100 bps price-signal cap bounds decision value |
| EB-02 | Medium | open | Owner-hour charge has no cumulative accounting surface |
| EB-03 | Medium | open | Economic viability unverifiable from source |
| EB-08 | Low | open | Advice profile absent from opening observation |
| EB-09 | Low | open | Pre-delivery signalRef rejection drops dueAt/enablingTool |
| EB-10 | Low | open | `get_advice` source/topic schema keys untyped |
| EB-11 | Low | open | Phase-keyed noise vs day-keyed dedupe |
| EB-12 | Low | open | `NO_OPERATOR` rejection is not recoverable (folded into EB-04) |
| EB-R1 | — | resolved | `adviceRequestKeys` / `advanceAdviceNight` / `deliveredSignals` |
| EB-R2 | — | resolved | Zero-cost negative-cash gate and hidden-truth band |

---

## EB-04 — High — Owner-hour counter never resets

**Evidence:** `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday`
(line 197) returns `Math.max(wellbeing.workedHoursToday,
infoNetwork.adviceOwnerHoursToday)`. `wellbeing.workedHoursToday` is reset to 0
in `src/farmbench/engine/labor-system.ts` (line 452), but no code in `src/`
resets `infoNetwork.adviceOwnerHoursToday` (only writes: `info-advice.ts`
line 759 and `market-advice.ts` line 224). The guard at `info-advice.ts`
line 531 (`workedHoursToday + source.ownerHours > 16`) therefore accumulates
across the entire run.

**Impact:** after 64 `extension_bulletin` reads (or any mix summing to 16 h),
every subsequent read returns `NO_OPERATOR` for the rest of the season and
year 2. Breaks the 365-day loop and second-season repeatability.

**Fix:** add a daily reset in `market-advice.ts#advanceAdviceNight` (called
from `finance-system.ts#createFinanceSystem`) that writes
`adviceOwnerHoursToday: 0` on the new day (or a dedicated
`resetAdviceDailyHoursNight`), and make `adviceOwnerHoursToday` read the
same-day value only (do not `max` with a stale seam).

**Positive regression:** two reads on day 1 (0.5 h), advance one day through
`runTick`, assert `adviceOwnerHoursToday === 0` and a day-2 read succeeds.
**Negative regression:** reads totalling > 16 h in one day still return
`NO_OPERATOR` with `workedHoursToday`, `requestedHours`, `limitHours`.

---

## EB-05 — High — Published accuracy does not bound realized direction

**Evidence:** `src/farmbench/engine/info-network.ts#adviceObservation`
(line 432) uses `accuracy` only as the multiplicative noise spread
`1 - accuracy`. With `extension_bulletin` (accuracy 0.78, bias 0.02,
fidelity 0.76, staleness 1.45), `value/truth = 1.02 + raw × 0.2424` with
`raw ∈ [-1, 1)`, i.e. `value/truth ∈ [0.7776, 1.2624]`. The sign of `value`
always matches `truth`.

**Impact:** the advertised "probability the source's read is directionally
right" (0.78) is not honoured; direction is ~100% of draws. Comparing this
0.78 source against the paid 0.86 agronomist on published accuracy is
misleading.

**Fix:** add a seeded direction draw in `info-network.ts`
(`adviceDirectionDraw(seed, coordinate, accuracy)`) and apply it in
`info-advice.ts#infoAdviceToolEntries` so the reported delta flips sign with
probability `1 - accuracy` around the bias-pulled value; document the hit rate
in `AdviceObservation`.

**Positive regression:** 10 000 seeded draws for `extension_bulletin` against a
fixed truth match direction within ±0.02 of 0.78 (and 0.9 for
`herd_veterinarian`).
**Negative regression:** a low-accuracy source must not always report above
truth when bias > 0.

---

## EB-06 — Medium — Live-tick lag delivered one day late

**Evidence:** `src/farmbench/engine/tick.ts#runTick` sets
`completedClock: state.clock` (line 96, pre-advance);
`src/farmbench/engine/finance-system.ts#createFinanceSystem` uses `ctx.clock`
(`completedClock`) for `advanceAdviceNight(next, ctx.clock)` (line 183). The
Night tick that rolls into day D+1 still sees `current.day = D`, so a request
with `dueAt = D+3` is only matched on the Night of D+3 and first appears in
state on D+4 morning.

**Impact:** the result advertises `dueAt`/`decisionUsableAt = D+3`, but the
signal is not resolvable until D+4 — one day of lost decision value.

**Fix:** in `finance-system.ts#createFinanceSystem`, call
`advanceAdviceNight(next, postAdvanceClock)` (or have `advanceAdviceNight`
deliver requests due on `current.day + 1` when invoked from the Night composer).

**Positive regression:** via `runTick`, a day-1 `extension_bulletin` price read
is resolvable on day-4 morning (`adviceSaleDecision.ok === true`).
**Negative regression:** the signal is not resolvable on day-3 evening.

---

## EB-07 — Medium — Lag never applied to extension weather/equipment reads

**Evidence:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
stages `pending = marketTopic ? makePendingAdviceRequest(...) : null` and
`weatherPending` only when `weather !== null && source.id ===
'paid_weather_service'`. `equipment` is not in `ADVICE_TOPICS`
(`market-advice.ts` line 33). An `extension_bulletin` read on
`weather|heat|cold|storm|frost|equipment` therefore returns
`decisionUsable: false` with no `dueAt`/`signalRef` and never stages a signal.

**Impact:** the published 3-day lag is ignored on 6 of the 13 supported topics;
those reads are persisted but never decision-usable.

**Fix:** stage a `PendingAdviceRequest` for every source/topic (or record
`lagDays` on `AdviceRead` and reject decision use before `observedAt + lagDays`).

**Positive regression:** a day-D extension `weather` read returns `dueAt =
D+3` and `signalRef`; `get_advice({signalRef})` is `UNKNOWN_ID` on day D and
`OK` after the lag.
**Negative regression:** a same-day weather decision is not accepted.

---

## EB-01 — Medium — 100 bps price-signal cap bounds decision value

**Evidence:** `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
= 100 (line 87) is enforced in `adviceBoundedMultiplier`
(`adviceSalePriceMultiplier`, line 563) and in `sell_spot`
(`markets-tool-sell-spot.ts` line 703).

**Impact:** the bulletin's price signal can move settlement by at most 1%,
bounding its entire decision value far below its published error band.

**Fix:** publish a per-topic cap (or one proportional to the source's error
band) rather than a flat 100 bps ceiling, and echo the applied cap and
value/errorBand in `sell_spot`.

**Positive regression:** a `price` signal inside the cap moves the quote by the
drift and echoes `capBps`.
**Negative regression:** a drift beyond the cap is clamped, never exceeded.

---

## EB-02 — Medium — Owner-hour charge has no cumulative accounting surface

**Evidence:** `info-advice.ts` calls `chargeAdviceHours` (line 736) but only
persists `wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday`.
The per-read `ownerHours` is echoed, but no cumulative total or remaining
daily budget is published in `get_advice` or the `info` slice
(`observe.ts` lines 5632–5842).

**Impact:** the only real cost of the free source (0.25 owner-hours) is
observable only through the 16-hour guard; an agent cannot budget against it.

**Fix:** publish `ownerHoursToday` and `ownerHoursRemainingToday` in the
`get_advice` result and in `buildObservation`'s `info` slice (sourced from
`adviceOwnerHoursToday`), and add the daily reset from EB-04.

**Positive regression:** after a read, the result reports
`ownerHoursToday = 0.25` and `ownerHoursRemainingToday = 15.75`.
**Negative regression:** a blocked read reports `ownerHoursToday` unchanged.

---

## EB-03 — Medium — Economic viability unverifiable from source

**Evidence:** there is no per-read realized-outcome record. `buildObservation`'s
`outcomeToDate` matches only a resolved `forecast` with the same topic/subject
(`observe.ts`), and `get_advice` writes no forecast. Expected effect is bounded
at 100 bps (EB-01) and realized direction is not the published accuracy
(EB-05).

**Impact:** neither a source audit nor a fixed-seed probe can establish whether
a season of `extension_bulletin` reads is profitable.

**Fix:** add an `adviceOutcomeReadout` helper in `observe.ts#buildObservation`
that, for each retained read with a matching realized market close or harvest
result, publishes a signed realized error and counts disposed reads; then a
probe can reconcile owner-hours against decisions changed.

**Positive regression:** a read with a matching later close reports a signed
`outcomeToDate` and is counted once.
**Negative regression:** no close means no outcome record (never fabricated).

---

## EB-08 — Low — Advice profile absent from opening observation

**Evidence:** `buildStartingState` (`scenario.ts` line 795) seeds only
`wellbeing`; `buildObservation` (`observe.ts` line 5632) emits `infoView` only
when `infoNetwork` exists.

**Fix:** initialise `infoNetwork: { rumours: 0, knowledgeFlags: [],
adviceReads: [] }` in `buildStartingState`, or emit the `info` slice with empty
defaults.

**Positive regression:** the opening observation includes
`info.adviceSources` with the `extension_bulletin` entry.
**Negative regression:** an absent `infoNetwork` does not throw.

---

## EB-09 — Low — Pre-delivery `signalRef` rejection drops dueAt/enablingTool

**Evidence:** `adviceSaleDecision` (`market-advice.ts` line 527) returns
`UNKNOWN_ID` and `get_advice` (line 336) returns `{signalRef, reason}`; neither
looks up `pendingAdviceRequests` to disclose `dueAt`.

**Fix:** when no delivered signal matches, search `pendingAdviceRequests` for
the ref and return `dueAt` and `enablingTool: 'get_advice'`.

**Positive regression:** a staged `signalRef` queried on the request day
returns `dueAt`.
**Negative regression:** an unknown ref still returns bare `UNKNOWN_ID`.

---

## EB-10 — Low — `get_advice` source/topic schema keys untyped

**Evidence:** `info-advice.ts` declares `source: {}`, `sourceId: {}`,
`topic: {}`, `crop_id: {}` (no `type`). `stringArgAny` returns `''` for a
non-string.

**Fix:** type `source`/`sourceId`/`source_id`/`topic`/`crop_id` as
`{ type: 'string' }`.

**Positive regression:** `get_advice({source: 'extension_bulletin'})` returns
`OK` with `costCents: 0`.
**Negative regression:** `get_advice({source: 123})` returns `VALIDATION_ERROR`.

---

## EB-11 — Low — Phase-keyed noise vs day-keyed dedupe

**Evidence:** `info-advice.ts` noise uses
`rngPhaseCoordinate(yearIndex, phase, 'advice', source.id)` while the dedupe key
is `advice:source:topic:year:day` (no phase). The same read in a different phase
yields a different value for the same seed.

**Fix:** drop the phase from the noise coordinate (use year + day).

**Positive regression:** the same day's read value is identical in morning and
afternoon for a fixed seed.
**Negative regression:** a different day still draws a different value.

---

## EB-12 — Low — `NO_OPERATOR` recovery (folded into EB-04)

The `NO_OPERATOR` rejection carries `workedHoursToday/requestedHours/limitHours`
but no `enablingTool` and no way to reset. Folded into EB-04's fix (daily reset
plus `enablingTool: 'advance_one_day'` when the limit is the daily cap).

---

## EB-R1 — resolved — Idempotency, Night delivery and persisted signals

`adviceRequestKeys` dedupe every topic (including weather/equipment),
`createFinanceSystem` calls `advanceAdviceNight`, and delivered signals persist
in `deliveredSignals` (bounded at 24). Covered by committed artifact
`tests/unit/midfixes-contract-advice.test.ts`. Not re-opened.

## EB-R2 — resolved — Zero-cost negative-cash gate and hidden-truth band

The zero-cost read is not blocked by negative cash (guard is
`visitCostCents > 0`), and `adviceObservation` publishes a coarse band derived
from published parameters only, with a `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`
floor and no realized noise. Covered by committed artifacts
`tests/unit/midfixes-contract-advice.test.ts` and
`tests/unit/tools/info-observation-honesty.test.ts`. Not re-opened.

---

# Implementation status (2026-12-31)

All twelve open findings are implemented and verified by the new
`tests/unit/entity-readiness/contractors-extension-bulletin.test.ts`
(21 tests, all passing). Two pre-existing tests were updated where they
encoded the old, wrong contract (the flat 100 bps cap and the day-after-Night
delivery date).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| EB-04 | High | Implemented and verified | `src/farmbench/engine/market-advice.ts`: new `ADVICE_OWNER_HOURS_PER_DAY = 16`, new `resetAdviceOwnerHoursToday()`, `advanceAdviceNight` calls it on every Night rollover; `src/farmbench/tools/registry/info-advice.ts` guard uses the shared constant | `EB-04 owner-hour budget resets with the day` (positive + negative) |
| EB-05 | High | Implemented and verified | `src/farmbench/engine/info-network.ts`: new `adviceDirectionSign()`, `adviceObservation(..., direction = 1)` flips the reported value when the seeded sign is `-1`; `src/farmbench/engine/market-advice.ts`: `PendingAdviceRequest.direction` carried to delivery; `src/farmbench/tools/registry/info-advice.ts` draws and passes it | `EB-05 published accuracy bounds realized direction` (10k-draw hit rate 0.78 ± 0.02, 0.9 ± 0.02, low-accuracy negative) |
| EB-06 | Medium | Implemented and verified | `src/farmbench/engine/finance-system.ts`: `advanceAdviceNight(next, state.clock)` (post-advance clock); `src/farmbench/tools/registry/info-advice.ts`: `decisionUsableAt = staged.dueAt` | `EB-06 the lag is delivered on its due day` (real `createFinanceSystem` Night close); `tests/unit/final-workers-advice.test.ts` updated |
| EB-07 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts`: `isStagedAdviceTopic` accepts `equipment`; `advanceAdviceNight` partitions delivered requests by source array instead of topic class; `src/farmbench/tools/registry/info-advice.ts`: weather pending staged for every source, equipment pending staged and persisted | `EB-07 the published lag applies to weather and equipment reads` (positive weather, negative equipment) |
| EB-01 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts`: new `ADVICE_SALE_PRICE_CAP_MAX_BPS = 300`, new `adviceSalePriceCapBps(sourceId)`, `signalPriceCapBps()` clamps a stored `capBps` to the source cap, `adviceBoundedMultiplier` ceiling raised to the max, delivered `capBps` per source; `src/farmbench/tools/registry/markets-tool-sell-spot.ts`: clamps to the max and echoes `capBps`, `signalValue`, `signalErrorBand`; `src/farmbench/tools/registry-work-orders.ts`: weather clamp uses the max; `src/farmbench/tools/registry/info-advice.ts`: per-source `capBps` and `priceCapBps` in the source table | `EB-01 the price cap scales with the source edge` (positive cap 168 bps for the bulletin, negative forged cap clamp); `tests/market-advice-settlement.test.ts` updated |
| EB-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: `ownerHoursToday`, `ownerHoursRemainingToday` on every read and on `NO_OPERATOR`; `src/farmbench/engine/observe.ts`: `info.adviceOwnerHoursToday`, `info.adviceOwnerHoursRemainingToday` | `EB-02 owner-hour accounting is published` |
| EB-03 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts`: new `adviceRealizedOutcome(state, read, current)`; `src/farmbench/engine/observe.ts`: per-read `realizedOutcome` plus `info.adviceOutcomeCounts` | `EB-03 realized outcomes are reconciliable from state` (positive close, negative no close) |
| EB-08 | Low | Implemented and verified | No source change needed in the current tree: `src/farmbench/engine/observe.ts` already defaults `infoNetwork` and emits the `info` slice unconditionally with `adviceSources` | `EB-08 the opening observation publishes advice profiles` (with and without an infoNetwork seam) |
| EB-09 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: an undelivered `signalRef` looks up pending requests and returns `dueAt`, `requestedAt`, `sourceId`, `topic`, `pending`, `enablingTool`; a truly unknown ref stays bare | `EB-07` pending-signal assertions (positive dueAt/enablingTool, negative unknown ref) |
| EB-10 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: `source`, `sourceId`, `source_id`, `topic`, `crop_id` typed as `{ type: 'string' }` | `EB-10 the advice source and topic schema keys are typed` (schema + dispatcher `VALIDATION_ERROR`) |
| EB-11 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: noise coordinate is `year:source:topic:subject` (no phase) | `EB-11 noise is day-keyed, not phase-keyed` (same-day equality, different-day change) |
| EB-12 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: `NO_OPERATOR` publishes `enablingTool: 'advance_one_day'` and `ownerHoursRemainingToday`; the daily reset from EB-04 makes it recoverable | `EB-04` negative test asserts `enablingTool` and `ownerHoursRemainingToday` |

## Intentional behavior changes

- `adviceOwnerHoursToday` now clears on the Night rollover, so a season is no
  longer self-blocking at 16 cumulative hours. The guard still compares the
  larger of the owner's worked hours and the advice hours, both same-day.
- A read's reported value can now be negative for a low-accuracy source; the
  sign agrees with the truth at the published accuracy rate.
- `decisionUsableAt` is the due day itself (the Night close that rolls into
  that day delivers the signal), not the day after.
- Weather and equipment reads stage delayed signals like market reads.
- The per-source price cap is `adviceSalePriceCapBps(sourceId)`: 100 bps floor,
  300 bps ceiling; the extension bulletin gets 168 bps. A stored `capBps` can
  only narrow it, never widen it.

## Comparability / golden impact

The noise coordinate, the directional sign, the one-day-earlier delivery and
the per-source price cap all change advice values for runs that actually buy
advice. Any golden/reference artifact captured from a run that called
`get_advice` for advice-affected sources is therefore stale and should be
regenerated out of band (not regenerated in this pass). A no-op run never
buys advice, so `tests/golden/noop-run.test.ts` and `tests/golden/canary-hashes.ts`
are not expected to drift.
