# Findings and fixes (neighbour_coffee)

Re-derived from current source on 2026-12-28 for
`prompts/plan-prompt/contractors-25-neighbour-coffee.md`.

Evidence class for all findings: **source-verified**. No runtime probe was run;
no finding claims runtime success. Finding ids `NC-01..NC-07` are preserved from
the prior audit lineage; `NC-05`/`NC-06` are recorded as **resolved** and are
not re-opened.

Ranking: Critical (core-loop blocker / state corruption / harness crash /
money mint) · High (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · Medium (partial mechanic,
hidden state, material agent friction) · Low (localised schema/doc/helper
drift).

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| NC-04 | High | open | Owner-hour counter never resets |
| NC-07 | High | open | Published accuracy does not bound realized direction |
| NC-08 | Medium | open | Live-tick lag delivered one day late |
| NC-09 | Medium | open | Lag never applied to neighbour weather/equipment reads |
| NC-01 | Medium | open | 100 bps advice sale cap bounds decision value |
| NC-02 | Medium | open | Owner-hour charge has no accounting surface |
| NC-03 | Medium | open | Economic viability unverifiable from source |
| NC-10 | Low | open | Advice profile absent from opening observation |
| NC-11 | Low | open | Pre-delivery signalRef rejection drops dueAt/enablingTool |
| NC-12 | Low | open | `get_advice` source/topic schema keys untyped |
| NC-13 | Low | open | Phase-keyed noise vs day-keyed dedupe |
| NC-05 | — | resolved | Idempotency / Night delivery / persisted signals |
| NC-06 | — | resolved | Zero-cost negative-cash gate and hidden-truth band |
| NC-14 | Low | open | `NO_OPERATOR` rejection is not recoverable (folded into NC-04) |

---

## NC-04 — High — Owner-hour counter never resets

**Evidence:** `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday`
(line 197) returns `Math.max(wellbeing.workedHoursToday,
infoNetwork.adviceOwnerHoursToday)`. `wellbeing.workedHoursToday` is reset to 0
in the Night wellbeing pass (`src/farmbench/engine/labor-system.ts` line 452),
but no code in `src/` resets `infoNetwork.adviceOwnerHoursToday` (only writes:
`info-advice.ts` line 758 and `market-advice.ts` line 224). The guard at
`info-advice.ts` line 531 (`workedHoursToday + source.ownerHours > 16`) therefore
accumulates across the whole run.

**Impact:** after 64 `neighbour_coffee` reads (or any mix summing to 16 h), every
subsequent read returns `NO_OPERATOR` for the rest of the season and year 2.
Breaks the 365-day operational loop and the repeatable-second-season gate.

**Fix:** add a daily reset in
`src/farmbench/engine/market-advice.ts#advanceAdviceNight` (called from
`src/farmbench/engine/finance-system.ts#createFinanceSystem`) that writes
`adviceOwnerHoursToday: 0` onto `infoNetwork` for the new day (or a dedicated
`resetAdviceDailyHoursNight` helper), and have
`adviceOwnerHoursToday(state)` read the same-day value only (do not `max` with
a stale seam).

**Positive regression:** two reads on day 1 (0.5 h), advance one day through
`runTick`, assert `adviceOwnerHoursToday === 0` and a day-2 read succeeds.
**Negative regression:** reads totalling > 16 h in one day still return
`NO_OPERATOR` with `workedHoursToday`, `requestedHours`, `limitHours`.

## NC-07 — High — Published accuracy does not bound realized direction

**Evidence:** `src/farmbench/engine/info-network.ts#adviceObservation` (line 432)
uses `accuracy` only as the noise spread `1 - accuracy`; the sign of the error
comes from the uniform `noise` draw plus the source `bias`. For
`neighbour_coffee` (accuracy 0.55, bias 0.08, fidelity 0.47, staleness 1.15),
`value/truth = 1.08 + raw × 0.2432`, so `value > truth` for ~66% of draws
regardless of the published 0.55 accuracy.

**Impact:** the advertised "probability the source's read is directionally
right" is not honoured; agents comparing sources on the published accuracy are
misled about supply of information quality.

**Fix:** add a seeded direction draw in
`src/farmbench/engine/info-network.ts` (e.g.
`adviceDirectionDraw(seed, coordinate, accuracy)`) and apply it in
`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` so the
reported delta flips sign with probability `1 - accuracy` around the bias-pulled
value; document the hit rate in `AdviceObservation`.

**Positive regression:** 10 000 seeded draws of `neighbour_coffee` against a
fixed truth match the truth's direction within ±0.02 of 0.55, and 0.9 for
`herd_veterinarian`.
**Negative regression:** a low-accuracy source must not always report above
truth when bias > 0.

## NC-08 — Medium — Live-tick lag delivered one day late

**Evidence:** `src/farmbench/engine/tick.ts#runTick` builds
`completedClock: state.clock` (line 96, pre-advance) and
`src/farmbench/engine/finance-system.ts#createFinanceSystem` passes
`context.completedClock` to `advanceAdviceNight` (line 183). At the night tick
that rolls into day D+1, `current.day` is still D, so a request with
`dueAt = D+1` is not delivered until the night tick rolling into D+2. The
delivered `observedAt` is the earlier day.

**Impact:** the result advertises `dueAt`/`decisionUsableAt = D+1` and the
delivered signal's `observedAt` says D+1, but the signal only first appears in
state on D+2 morning — hidden state, one day of lost decision value.

**Fix:** in `src/farmbench/engine/finance-system.ts#createFinanceSystem`, call
`advanceAdviceNight(next, state.clock)` with the post-advance clock (or make
`advanceAdviceNight` deliver requests due on `current.day + 1` when called from
the Night composer). Prefer a dedicated clock argument to keep day-365 night
semantics intact.

**Positive regression:** via `runTick`, a day-1 `neighbour_coffee` price read is
resolvable on day-2 morning (`adviceSaleDecision.ok === true`).
**Negative regression:** the signal is not resolvable on day-1 evening.

## NC-09 — Medium — Lag never applied to neighbour weather/equipment reads

**Evidence:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
stages `pending = marketTopic ? makePendingAdviceRequest(...) : null` and
`weatherPending` only when `weather !== null && source.id ===
'paid_weather_service'`. A `neighbour_coffee` read on
`weather|heat|cold|storm|frost|equipment` therefore returns
`decisionUsable: false` with no `dueAt`/`signalRef` and never stages a signal.

**Impact:** the published 1-day lag is silently ignored on 6 of the 13 supported
topics for this source; the read is persisted but never decision-usable.

**Fix:** stage a `PendingAdviceRequest` for every source/topic (or at minimum
record `lagDays` on `AdviceRead` and reject decision use before
`observedAt + lagDays`).

**Positive regression:** a day-D neighbour `weather` read returns a `dueAt` and
`signalRef`; `get_advice({signalRef})` is `UNKNOWN_ID` on day D and `OK` after
the lag.
**Negative regression:** a same-day weather decision must not be accepted.

## NC-01 — Medium — 100 bps advice sale cap bounds decision value

**Evidence:** `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
= 100 is applied in `adviceSalePriceMultiplier` and `sell_spot`;
`adviceBasisLockDecision` clamps basis to `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu`
and scales by accuracy.

**Impact:** a paid or free price signal can move settlement by at most 1%, so
the entire decision value of a read is bounded; this makes the source's
economic value almost nil relative to the noisy band (~37% of value).

**Fix:** publish a per-topic cap (or a cap proportional to the source's
published error band) rather than one flat 100 bps ceiling, and echo the
applied cap and the signal's value/errorBand in `sell_spot` so the agent can
compare expected value with the cap.

**Positive regression:** a `price` signal inside the cap moves the quote by the
drift and echoes `capBps`.
**Negative regression:** a drift beyond the cap is clamped, never exceeded.

## NC-02 — Medium — Owner-hour charge has no accounting surface

**Evidence:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
calls `chargeAdviceHours` (line 736) but the only persisted effect is
`wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday`; no ledger
entry, NAV line, or per-read `ownerHours` cost is reconciled, and the running
total is not published in the read result.

**Impact:** the sole real price of the free source (0.25 owner-hours) is only
observable through the 16-hour guard; an agent cannot see the accumulated cost
or budget against it.

**Fix:** publish `ownerHoursToday` and `ownerHoursRemainingToday` in the
`get_advice` result and in `buildObservation`'s `info` slice (sourced from
`adviceOwnerHoursToday`), and add the daily reset from NC-04 so the figure is
meaningful.

**Positive regression:** after a read, the result reports
`ownerHoursToday = 0.25` and `ownerHoursRemainingToday = 15.75`.
**Negative regression:** a blocked read reports `ownerHoursToday` unchanged.

## NC-03 — Medium — Economic viability unverifiable from source

**Evidence:** there is no per-read realized-outcome record. `buildObservation`
`outcomeToDate` only matches a `forecast` record with the same topic/subject;
`neighbour_coffee` writes no forecast. Expected effect is bounded at 100 bps
(NC-01) and the realized direction is not the published accuracy (NC-07).

**Impact:** neither a fixed-seed probe nor a source audit can establish whether
a season of neighbour-coffee reads is profitable.

**Fix:** add an `adviceOutcomeReadout` helper in
`src/farmbench/engine/observe.ts#buildObservation` that, for each retained read
with a matching realized market close or harvest result, publishes a signed
realized error, and record the count of disposed reads; then a probe can
reconcile owner-hours against decisions changed.

**Positive regression:** a read with a matching later close reports a signed
`outcomeToDate` and is counted once.
**Negative regression:** no close means no outcome record (never fabricated).

## NC-10 — Low — Advice profile absent from opening observation

**Evidence:** `src/farmbench/engine/observe.ts#buildObservation` (line 5632)
sets `infoView` only when `state.extendedSystems?.infoNetwork !== undefined`;
`buildStartingState` (`src/farmbench/engine/scenario.ts` line 795) seeds only
`wellbeing`. `get_info_network` also does not create the seam.

**Fix:** initialise `infoNetwork: { rumours: 0, knowledgeFlags: [], adviceReads: [] }`
in `buildStartingState`, or make `buildObservation` emit the `info` slice with
empty defaults when `infoNetwork` is absent.

**Positive regression:** the opening observation includes `info.adviceSources`
with the `neighbour_coffee` entry.
**Negative regression:** an absent `infoNetwork` does not throw.

## NC-11 — Low — Pre-delivery `signalRef` rejection drops dueAt/enablingTool

**Evidence:** `markets-tool-sell-spot.ts` returns `{crop, signalRef}` and
`get_advice` returns `{signalRef, reason}` for `UNKNOWN_ID`; neither looks up
the pending request to disclose `dueAt`.

**Fix:** in `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (or the
two callers), when no delivered signal matches, search
`info.pendingAdviceRequests` for the ref and return `dueAt` and
`enablingTool: 'get_advice'` in the rejection data.

**Positive regression:** calling `sell_spot` with a staged `signalRef` on the
request day returns `dueAt`.
**Negative regression:** an unknown ref still returns bare `UNKNOWN_ID`.

## NC-12 — Low — `get_advice` source/topic schema keys untyped

**Evidence:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
declares `source: {}, topic: {}, crop_id: {}` (no `type`). `stringArgAny`
returns `''` for a non-string, so `{source: 123}` falls into the no-source
branch and returns the general report instead of `VALIDATION_ERROR`.

**Fix:** type `source`/`sourceId`/`source_id`/`topic`/`crop_id` as
`{type: 'string'}` in the hand-written schema.

**Positive regression:** `get_advice({source: 'neighbour_coffee'})` still
returns `OK` with `costCents: 0`.
**Negative regression:** `get_advice({source: 123})` returns `VALIDATION_ERROR`.

## NC-13 — Low — Phase-keyed noise vs day-keyed dedupe

**Evidence:** `info-advice.ts` noise coordinate uses
`rngPhaseCoordinate(yearIndex, phase, 'advice', source.id)` while the dedupe
key is `advice:source:topic:year:day` (no phase). The same read requested in a
different phase yields a different value for the same seed.

**Fix:** drop the phase from the noise coordinate (use year + day) so a fixed
seed gives a fixed value for the day's read.

**Positive regression:** the same day's read value is identical in morning and
afternoon for a fixed seed.
**Negative regression:** a different day still draws a different value.

## NC-05 — resolved — Idempotency, Night delivery and persisted signals

`adviceRequestKeys` dedupe every topic (including weather/equipment), the Night
composer calls `advanceAdviceNight`, and delivered signals persist in
`deliveredSignals` (bounded at 24). Covered by
`tests/unit/midfixes-contract-advice.test.ts` (committed artifact). Not
re-opened.

## NC-06 — resolved — Zero-cost negative-cash gate and hidden-truth band

The zero-cost read is no longer blocked by negative cash (guard is
`visitCostCents > 0`), and `adviceObservation` publishes a coarse band derived
only from published parameters with a `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`
floor, never the realized noise. Covered by
`tests/unit/tools/info-observation-honesty.test.ts` (committed artifact). Not
re-opened.

## NC-14 — Low — `NO_OPERATOR` recovery

The `NO_OPERATOR` rejection carries `workedHoursToday/requestedHours/limitHours`
but no `enablingTool` and no way to reset; folded into NC-04's fix (daily reset
plus an `enablingTool: 'advance_one_day'` hint when the limit is the daily cap).


---

## Implementation status (2026-12-31)

All findings originally flagged above are implemented and verified against the
current source with a runtime regression suite
(`tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts`, 23 passing
tests). The original 2026-12-28 source-verified audit remains above as history.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| NC-04 | High | Implemented and verified | `src/farmbench/engine/market-advice.ts#resetAdviceOwnerHoursToday`, `#advanceAdviceNight`; `src/farmbench/engine/finance-system.ts` Night composer | `NC-04 owner-hour budget resets with the day` positive + negative |
| NC-07 | High | Implemented and verified | `src/farmbench/engine/info-network.ts#adviceDirectionSign`, `#adviceObservation`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | `NC-07 published accuracy bounds realized direction` (10k draws at 0.55 and 0.9; biased-source negative) |
| NC-08 | Medium | Implemented and verified | `src/farmbench/engine/finance-system.ts#createFinanceSystem` (`advanceAdviceNight(next, state.clock)`) | `NC-08 the lag-1 signal is live on day 2 morning` positive + negative |
| NC-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`weatherPending`, `equipmentPending` for every source); `src/farmbench/engine/market-advice.ts#isStagedAdviceTopic` | `NC-09 the lag applies to neighbour weather and equipment reads` positive + negative |
| NC-01 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts#adviceSalePriceCapBps`, `#ADVICE_SALE_PRICE_CAP_MAX_BPS`, `#signalPriceCapBps`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (echoes `capBps`, `signalValue`, `signalErrorBand`) | `NC-01 the neighbour price cap is bounded and echoed` positive + negative |
| NC-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` result (`ownerHoursToday`, `ownerHoursRemainingToday`); `src/farmbench/engine/observe.ts#buildObservation` `info` slice | `NC-02 owner-hour accounting is published` positive + negative |
| NC-03 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts#adviceRealizedOutcome`; `src/farmbench/engine/observe.ts#buildObservation` (`realizedOutcome`, `adviceOutcomeCounts`) | `NC-03 realized outcomes are reconcilable from state` positive + negative |
| NC-10 | Low | Implemented and verified | `src/farmbench/engine/observe.ts#buildObservation` (`infoView` built with empty `infoNetwork` default) | `NC-10 the opening observation publishes advice profiles` positive + negative |
| NC-11 | Low | Implemented and verified | `src/farmbench/engine/market-advice.ts#pendingAdviceRequestFor`, `AdviceSignalResolution.pendingRequest`, `AdviceContractDecision.pendingRequest`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry-work-orders.ts` pending-ref rejections; `src/farmbench/tools/registry/info-advice.ts` (pre-existing pending lookup) | `NC-11 a pre-delivery signalRef discloses its pending dueAt` positive + negative |
| NC-12 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` typed string schema keys | `NC-12 the advice source and topic schema keys are typed` positive + negative |
| NC-13 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` day-keyed noise coordinate | `NC-13 noise is day-keyed, not phase-keyed` positive + negative |
| NC-14 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`ownerHoursRemainingToday`, `enablingTool: 'advance_one_day'` in `NO_OPERATOR`); daily reset from NC-04 | `NC-04` negative and `NC-02` negative |
| NC-05 | — | Resolved (not re-opened) | verified still present: `adviceRequestKeys`, `advanceAdviceNight`, `deliveredSignals` | `midfixes-contract-advice.test.ts` (4 pass), `market-advice-settlement.test.ts` (9 pass) |
| NC-06 | — | Resolved (not re-opened) | verified still present: zero-cost negative-cash skip and `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` | `midfixes-contract-advice.test.ts`, `info-observation-honesty.test.ts` (existing) |

### Intentional behavior changes

- Pre-delivery `signalRef` rejections from `sell_spot`, `sign_marketing_contract`
  (basis) and work-order gates now include `pending: true`, the staged
  `sourceId`/`topic`/`requestedAt`/`dueAt`, and `enablingTool: 'get_advice'`
  instead of a bare `UNKNOWN_ID`; an unknown reference is still a bare
  `UNKNOWN_ID` without `dueAt`.
- `sell_spot` on a fresh price signal now echoes `capBps`, `signalValue` and
  `signalErrorBand` (pre-existing above) and the cap scales with source accuracy
  via `adviceSalePriceCapBps` (minimum 100 bps, maximum 300 bps). For
  `neighbour_coffee` (`accuracy 0.55`, edge 0.10) the cap remains the 100 bps floor.
- `get_advice` direction is now seeded by the published accuracy, so a read is
  directionally correct at the advertised rate instead of bias-dominated.

### Commands run

- `bun test tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts` — 23 pass, 0 fail.
- `bun test tests/unit/entity-readiness/contractors-extension-bulletin.test.ts` — 21 pass, 0 fail.
- `bun test tests/market-advice-settlement.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/midfixes-contract-advice.test.ts` — 4 pass, 0 fail.
- `bunx biome check` on the five touched files — 0 errors (10 pre-existing warnings).

No golden/reference artifacts were regenerated or changed.
