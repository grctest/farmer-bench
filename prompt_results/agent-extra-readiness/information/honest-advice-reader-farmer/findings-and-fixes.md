# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical findings.

## AD-01 - High - The published run seed makes the advice noise draw - and therefore the concealed truth - recomputable

- **Evidence class:** source-verified.
- **Where:**
  - Seed publication: `src/farmbench/engine/facade.ts:217` ->
    `src/farmbench/engine/run-config.ts#publishWeatherSeed` (401-405); returned by
    `get_run_config` (`src/farmbench/tools/registry/foundation.ts:882-890`,
    dispatched at 1210-1211; tool declared at 205).
  - Seed into tools: `src/farmbench/runner/dispatcher.ts:630`.
  - Draw: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
    (579-596) -> `src/farmbench/core/rng.ts#uniform` (96-120) and
    `rngPhaseCoordinate` (107-120).
  - Inversion target: `src/farmbench/engine/info-network.ts#adviceObservation`
    (445-484).
  - Other published factors: `lagDays` (info-advice.ts:750-751),
    `observationFidelity` (772), `marketSensorMultiplier` (773).
- **Why:** `uniform` is a stateless hash of `(seed, stream, day, phase, index)`.
  The agent is given the seed, the clock (day/yearIndex/phase), the source id and
  the fidelity, so it can recompute `u`, then
  `noise = (2u-1) * fidelity * (1 + lagDays*0.15)`, then solve
  `truth = rounded / (1 + bias + noise*(1-accuracy))` for a positive truth. The
  delayed signal reuses the same captured noise
  (`src/farmbench/engine/market-advice.ts:115-117`, 384-389), so waiting does not
  help. This defeats the lens guarantee even though `errorBand` itself is
  non-invertible. Exploitability requires the agent to know the RNG addressing;
  the seed being public is what removes the last secret.
- **Exact fix:** derive the advice noise from a run-private salt that is never
  published (persist it in engine-private state so replay stays deterministic),
  or stop publishing the run seed through `get_run_config` (expose a derived,
  non-invertible handle instead), or hash the seed with a server-only pepper
  before the `advice` stream. Keep `errorBand` unchanged.
- **Positive regression scenario:** with the same public run config, an agent
  implementing `uniform` cannot reproduce a source read's noise, while two runs
  with the same persisted state replay bit-identically.
- **Negative regression scenario:** `forecastWeatherWithConfidence`,
  `dailyWeather` and every other weather consumer that legitimately needs the
  seed keep working unchanged.

## AD-04 - Medium - No automated evidence that the concealed truth cannot be reconstructed

- **Evidence class:** source-verified (test coverage search).
- **Where:** the only advice-band test is
  `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts:375-379`
  (asserts fidelity scaling by `MIN_ADVICE_ERROR_BAND_MULTIPLIER`). No test
  references the seed-based reconstruction, and no test pins which run-config
  fields may be published.
- **Why:** the guarantee is currently enforced by prose and by the band formula;
  the value equation's secrecy assumption (unknown noise) is untested, which is
  why AD-01 survives.
- **Exact fix:** add a unit test that, for a fixed seed and known coordinates,
  asserts `adviceObservation` output cannot be inverted with only published
  fields - i.e. it must fail until AD-01 is fixed - plus a test that
  `runConfigReport` does not expose the advice draw seed (or that the advice
  draw is salted). Do not weaken the existing band test.
- **Positive regression scenario:** the reconstruction test passes only when
  the draw is salted/unpublished.
- **Negative regression scenario:** band-fidelity and determinism tests keep
  passing.

## AD-02 - Low - The documented equipment handoff says `adviceReadId`, but `buy_machine` reads only `recommendationId`, and `get_advice` accepts an ignored `recommendationId`

- **Evidence class:** source-verified.
- **Where:** description at
  `src/farmbench/tools/registry/info-advice.ts:272` ("consumed by buy_machine
  through adviceReadId"); the response publishes `adviceReadId` (762) and
  `recommendation` (769-771). Consumer:
  `src/farmbench/tools/registry/machinery.ts:1016-1061` reads
  `recommendationId` only. Alias table maps only
  `recommendation_id: 'recommendationId'` (`src/farmbench/tools/registry-types.ts:317`).
  Fallback schema adds `recommendationId` as a `get_advice` handler key
  (`src/farmbench/tools/input-schema-fallbacks.ts:1383`) but the handler reads
  only `adviceReadId`/`read_id` (info-advice.ts:275-279).
- **Why:** an agent following the published instruction passes `adviceReadId` to
  `buy_machine`, which does not read that key; conversely `get_advice` accepts
  `recommendationId` and silently ignores it (falls through to free guidance).
  The intended advice-to-purchase path is only expressible by copying the
  `adviceReadId` value into `recommendationId`.
- **Exact fix:** accept `adviceReadId`/`advice_read_id` as aliases in
  `buy_machine` (in addition to `recommendationId`), or rename the published
  field and handoff text to `recommendationId`; remove `recommendationId` from
  the `get_advice` fallback keys or map it to `adviceReadId` in the handler.
- **Positive regression scenario:** `buy_machine` with `adviceReadId` equal to a
  persisted fresh equipment read applies the recommendation and validates
  machine and new/used match.
- **Negative regression scenario:** an expired read still returns
  `STALE_ADVICE`; a mismatched machine still returns `VALIDATION_ERROR`.

## AD-03 - Low - `AdviceRead.errorBand` is documented as an upper bound although the producer says it is not a bound

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-state.ts#AdviceRead` (181-182) says
  "Fidelity-scaled published upper bound on plausible error"; the producer
  `src/farmbench/engine/info-network.ts#adviceObservation` (417-433, 463-474)
  says it "is not a guaranteed upper bound: a large noise draw can exceed it".
- **Why:** an agent reading the retained-read contract may treat the band as a
  hard bound and discard the true value when reasoning, which is exactly the
  wrong trust calibration. The producers' own doc is authoritative.
- **Exact fix:** reword the `AdviceRead.errorBand` comment to "coarse published
  error scale; not a guaranteed bound".
- **Positive regression scenario:** documentation states one consistent
  meaning; no behavior change.
- **Negative regression scenario:** none - comment-only change.

## Notes (not findings)

- For weather topics the concealed value is the same forecast point the tool
  publishes in the same response (`publishedForecast` / `forecast.point`, and
  `storm` via `sanitizedAdviceTopicData`, info-advice.ts:167-184, 603-607, 794-798),
  and `get_weather_forecast` publishes the point for free
  (`src/farmbench/tools/registry/observe.ts:496`). The withholding is vacuous
  there but not a hidden-truth leak.
- `errorBandBeforeSensor`/`errorBandAfterSensor` (info-advice.ts:774-787) are
  bands computed from already-published quantities; redundant but not a leak.
- The no-source response republishes raw `AdviceRead` records
  (info-advice.ts:405) including `minTempC`; public via the free forecast tool,
  so not a hidden-truth leak, but it bypasses the sanitized projection.
- `PUBLISHED_ADVICE_SOURCES` redaction, bias/conflict helpers, delivered-signal
  freshness and the sale memo were re-checked and found sound.
- The older run's finding that an unsupported topic with no source silently
  returns free guidance is **not reproducible in the current source**: topic
  validation (info-advice.ts:344-360) now precedes the no-source return
  (388-434), so `get_advice { topic: 'nonsense' }` returns `INVALID_TOPIC`.
