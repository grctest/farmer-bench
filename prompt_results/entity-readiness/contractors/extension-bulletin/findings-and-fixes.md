# Findings and fixes — extension bulletin

Ranking: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift). All findings **source-verified**; none runtime-probed.

---

## EB-01 — Critical — Unregistered handler codes become HARNESS_ERROR

`INVALID_TOPIC` (`src/farmbench/tools/registry/info-advice.ts:274`) and `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:346`) are returned by `get_advice` but are absent from `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:149`). `isKnownToolCode` (`tool-codes.ts:748`) rejects them, so `invokeTool` (`src/farmbench/runner/dispatcher.ts:1430-1443`) returns `HARNESS_ERROR`, pushes a harness fault and sets `harness:true` on an ordinary agent call. Guard/retry paths are broken and telemetry is corrupted. Applies to every source, including this one.

**Fix:** add both literals to `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts` (and to `DOMAIN_REJECTION_CODES` if domain-rejection classification is desired); keep the handler codes unchanged.
- **Positive regression:** a duplicate `extension_bulletin topic=price` read and an unsupported topic return their specific codes with `harness:false` and unchanged state.
- **Negative regression:** assert `harnessFaults` does not increase for either call; the current code must fail this until fixed.

## EB-02 — High — Captured fidelity dropped on Night delivery

`advanceAdviceNight` calls `adviceObservation(request.sourceId, grounded.truth, request.noise)` (`src/farmbench/engine/market-advice.ts:322-326`) without the stored `request.fidelity`, so `fidelityMultiplier` defaults to 1 and the delivered `errorBand` is coarser than the immediate read's 0.76-scaled band. An agent comparing the two sees contradictory precision for one purchase.

**Fix:** pass `request.fidelity` as the fourth argument: `adviceObservation(request.sourceId, grounded.truth, request.noise, request.fidelity)` in `market-advice.ts`.
- **Positive regression:** delivered `observation.errorBand` equals a same-seed immediate read's band for the same topic/source.
- **Negative regression:** assert the delivered band is not the fidelity-1 value; changing stored fidelity changes both bands together.

## EB-03 — High — Advice signal has no economic consequence

`sell_spot` validates the fresh signal and appends `adviceSaleMemo` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:107-133`), but `sellSpot`/`sellSpotLot` receive the engine-derived `effectivePrice` (`:579-601`). No price, quantity, quality, standing or NAV depends on the advice value; there is no advice NAV bucket (`lat.md/scoring.md#Optional NAV buckets...`). The advertised "act on the bounded advice" loop is advisory-only.

**Fix:** if decision-usefulness is intended, define an engine-owned adjustment keyed to the delivered topic/value and consume it in `sell_spot` settlement under an explicit published cap; if advisory-only is the product decision, publish that limitation in `get_advice` data and the tool description.
- **Positive regression:** paired fixed-seed runs with/without a fresh signal show a bounded, attributable cash delta.
- **Negative regression:** caller-supplied signal value/band must never bypass the engine price; a stale or forged `signalRef` still rejects.

## EB-04 — Medium — Lag delays the decision signal, not the returned observation

`get_advice` returns an `observation` built from day-D truth with only a backdated `observedAt = offsetInfoDays(current,-3)` label and a wider noise (`stalenessMultiplier = 1.45`, `src/farmbench/tools/registry/info-advice.ts:437,466,455-460`). Acting on the returned number on day D faces no real 3-day delay.

**Fix:** derive the returned `observation` from truth at `observedAt` (or expose only the pending `signalRef` as usable for decisions) and mark the immediate value `provisional`.
- **Positive regression:** a day-D read's returned value matches day-(D-3) truth up to published noise; the day-D+3 signal matches day-D+3 truth.
- **Negative regression:** changing lag from 3 to 0 or 1 must change the usable truth date, not just noise width/labels.

## EB-05 — Medium — `buildObservation` omits lag, cost and precision

`info.adviceReads` publishes only `{id, sourceId, topic, expiresAt}` plus `enablingTool:'get_advice'` (`src/farmbench/engine/observe.ts:1765-1771,2281-2290`); lag, cost, owner-hours, accuracy/bias and a pending `dueAt`/`signalRef` are absent. The stage requirement to disclose lag and cost in observation is unmet — here the hidden lag is the longest of the free sources (3 days).

**Fix:** add published source fields (`costCents`, `lagDays`, `ownerHours`, `accuracy`, `bias`) and pending `dueAt`/`signalRef` to the `info` view in `observe.ts`.
- **Positive regression:** an agent using only `get_observation` can see the 3-day lag and 0¢/0.25 h cost and the next enabling tool.
- **Negative regression:** no hidden truth field enters the observation; field values stay state-derived.

## EB-06 — Medium — Single delivered-signal slot overwrites concurrent reads

`advanceAdviceNight` keeps only the newest due signal in `lastPriceSignal` (`src/farmbench/engine/market-advice.ts:346-365`), and `adviceSaleDecision` checks only that slot (`:376-388`). A `signalRef` from an overwritten source (e.g. a prior `extension_bulletin` read after a `neighbour_coffee` read) returns `UNKNOWN_ID`. The 3-day signal is especially likely to be overwritten by faster sources.

**Fix:** store delivered signals in a bounded `Map`-like array keyed by `signalRef` and resolve by key in `adviceSaleDecision`, retaining a cap and oldest-first eviction.
- **Positive regression:** two different sources read on the same day both yield usable, independently fresh `signalRef`s.
- **Negative regression:** an unknown/expired ref still returns `UNKNOWN_ID`/`STALE_ADVICE` without mutating state.

## EB-07 — Medium — Duplicate guard only applies to market topics

`requestKey` is appended to `adviceRequestKeys` only when `pending !== null` (`src/farmbench/tools/registry/info-advice.ts:538-545`), i.e. only for grounded market topics. Repeated `topic=weather|heat|cold|storm|frost|equipment` reads are not deduped and re-charge owner-hours.

**Fix:** persist `requestKey` for every source/topic read (compute it for non-market topics as already done at `:342`) so `DUPLICATE_ADVICE_REQUEST` covers all reads. Pair with EB-01 so the code is not converted to `HARNESS_ERROR`.
- **Positive regression:** two identical weather-topic reads on one day return `DUPLICATE_ADVICE_REQUEST` and charge hours once.
- **Negative regression:** distinct topics/days still allow independent reads.

## EB-08 — Medium — Reflection phase offers mutating `get_advice` as read-only

`availableToolsForSession` admits any tool whose name starts with `get_` during reflection (`src/farmbench/runner/dispatcher.ts:486-499`), although the `get_advice` definition sets `readOnly:false` (`info-advice.ts:210`); `toolViewFor` also labels it read-only by name heuristic (`registry.ts:574`). A reflection-round call can persist an `AdviceRead` and spend owner-hours while treated as read-only.

**Fix:** gate reflection on `tool.readOnly === true` only, and keep `get_advice` `readOnly:false` (or add an explicit `reflectionSafe` flag).
- **Positive regression:** `get_advice` is absent from the reflection tool list; a reflection attempt is rejected non-destructively.
- **Negative regression:** genuinely read-only `get_*` tools remain available in reflection.

## EB-09 — Low — Free read blocked at negative cash

`if (state.finance.cashCents < visitCostCents)` (`src/farmbench/tools/registry/info-advice.ts:350`) rejects a 0¢ read whenever cash is negative, despite no fee being due.

**Fix:** skip the cash gate when `visitCostCents === 0` (still enforce the 16-hour operator gate).
- **Positive regression:** a farm with `cashCents=-1` can take a 0¢ read and is charged only owner-hours.
- **Negative regression:** a paid source with insufficient cash still returns `INSUFFICIENT_FUNDS`.

## EB-10 — Low — Schema/handler argument drift on the staleness check

The generated provider schema admits the unused `recommendationId` while omitting the handler-read `adviceReadId`/`read_id` (`src/farmbench/tools/input-schema-fallbacks.ts:671`; `tools/input-schema-fallbacks.json` `tools.get_advice`), so the advertised stale-read check (`info-advice.ts:218,229-240`) is unreachable from a schema-compliant caller; dispatch validation is permissive (`tool-validation.ts:54`, `registry.ts:432`).

**Fix:** add `adviceReadId`/`read_id` to `get_advice` keys in `DEALER_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:670-674`) and remove `recommendationId` from `get_advice` (keep it on `buy_machine`).
- **Positive regression:** a provider-declared `get_advice` schema can express `adviceReadId` and the stale path returns `STALE_ADVICE`.
- **Negative regression:** unknown keys are still rejected by the exported closed schema.
