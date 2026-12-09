# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — Medium — Weather advice read publishes the exact truth input (`minTempC`)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-advice.ts` (`invoke`), read field `minTempC` at `:621-623`; truth from `weatherAdviceGround` at `:104-153` consumed at `:522-524`; observation built at `:596`.
- Why: For topics `weather`, `cold` and `frost` the truth is `forecast.point.tMinC`. The same number is stored on the `AdviceRead` as `minTempC` and returned to the agent. The agent can compute `value - minTempC` exactly, which is the realized error the module documents as never published. `lat.md/information-programs.md#Advice and rumours` promises the published form omits truth. The value is also reachable from the free `get_weather_forecast`, so no engine state is newly exposed, but `get_advice` itself breaks its own guarantee.
- Exact fix: do not persist `minTempC` on the read; replace `:621-623` with a coarse, published-parameter-derived band, or drop the field entirely. If a frost gate needs a temperature, pass the already-public forecast through the same `sanitizedAdviceTopicData` allow-list instead of the exact point value.
- Positive regression scenario: buy a frost read on a seeded day; assert the returned object has no field equal to the truth used to build `observation.value`, and that `value - any published number` is not the exact error.
- Negative regression scenario: a price read still returns `value` and coarse `errorBand`, and a valid frost gate still reports `frostGate`/`frostRequiresOverride`/`frostQualityRisk`.
- Re-verified: `minTempC` is still persisted from `weather.forecast.point.tMinC` (`src/farmbench/tools/registry/info-advice.ts:621-623`) while the advice truth for `weather`/`cold`/`frost` is that same `minTempC` (`:128-152`, consumed at `:522-524`); `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|` (`src/farmbench/engine/info-network.ts:444-447`), so with published `accuracy`/`bias` the exact error `|value - truth|` is recoverable (source-verified).
- Improved fix: dropping `minTempC` alone does not close the path. The same response also returns `forecast: published` (`info-advice.ts:797`), and `publishedForecast` only tightens `confidence` while leaving `point` (including `point.tMinC`) exact (`:187-211`); `adviceReads` in the free read returns the full `AdviceRead` objects including `minTempC` (`:405`). Remove/coarsen `minTempC` from every published projection, sanitize the published `point` (or omit tMinC), and keep an internal, non-serialized value for the frost gate at `tools/registry-work-orders.ts:681-684` (or derive a `frostGate` field instead). Also note the truth is already reachable through the free weather forecast, which bounds the real-world impact to a contract violation rather than new hidden-state disclosure. Positive: a frost read returns no field from which `value - truth` is exact, in the immediate response and in `adviceReads`; negative: the frost gate still works and price reads are unchanged.

## F2 — Low — `errorBand` cannot be used as a confidence interval

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#adviceObservation` (`:451-460`), documented at `:403` and `:427`.
- Why: The band is a coarse scale from published parameters, not a bound on the noise envelope. An agent that treats `value ± errorBand` as an interval will sometimes exclude the truth. This is intentional anti-leak design but is a usability limit for decision-making.
- Exact fix: add an explicit `errorBandIsBound: false` field (or rename to `errorScale`) so the semantics are machine-readable, and document the recommended alternative (use `accuracy`/`bias` to discount rather than to bound).
- Positive regression scenario: assert the published object declares the band is not a bound.
- Negative regression scenario: no extra precision is added and the band is still not derived from the noise draw.
- Re-verified: `errorBand` is still `ceil(((|bias| + spread) * max(1, |value|) * 1.5 * fidelity) * 4) / 4` from published parameters (`src/farmbench/engine/info-network.ts:451-460`), and the interface still documents it as "not an error bound" (`:403`, `:410-411`, `:427`) (source-verified). Fix valid as written; it is additive and changes no precision.

## Notes (no finding)

- `adviceQualityMultiplier` and `adjustedRiskRate` have live callers (`info-advice.ts:564-565`, `quote.ts:72`) and only adjust fidelity.
- `adviceSaleMemo` writes only `value±errorBand` into the ledger (`market-advice.ts:501-503`).

## New findings (enhancement pass)

## NEW-01 — Low — Owned sensors are not surfaced in the observation infoView

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` infoView (`:3025-3074`); sensor read `src/farmbench/tools/registry/info-value.ts:124`.
- Why: the infoView publishes active subscriptions, their noise multiplier, covered sources, the subscription catalog, active advice reads and pending advice, but never the agent's installed sensors. Sensors directly tighten advice precision (`sensorNoiseMultiplier`, `info-advice.ts:543-548`), so an agent planning a paid read cannot see from observation which sensor coverage it already owns. This is the claim stage 1 already recorded as "F3" but was missing from this file. Mitigation: `get_sensors` (`info-economy.ts:410-429`) and `get_value_of_information` (`info-value.ts:124`) expose the same list, so this is agent friction, not a dead capability.
- Exact fix: add `sensors: activeSensors(readInfo(state).sensors, current)` (id, fieldId, kind, installed/expires dates) to the infoView, mirroring `info-value.ts:124`; import `activeSensors` from `engine/info-sensors.ts` and `readInfo` from `info-common.ts`.
- Positive regression scenario: after `buy_sensor`, the observation's infoView lists the active sensor with its field and expiry.
- Negative regression scenario: with no sensors the infoView gains an empty list and no other observation field changes.

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
|---|---|---|---|
| F1 | Medium | Confirmed | `info-advice.ts:621-623`; `info-network.ts:444-447` source-verified |
| F2 | Low | Confirmed | `info-network.ts:403,427,451-460` source-verified |
| NEW-01 | Low | New | `observe.ts:3025-3074`; `info-value.ts:124` source-verified |

Counts: confirmed 2, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1. Fixes: F1 needs improvement (published `forecast.point` and `adviceReads` also carry the truth input), F2 valid as written. No fix collides with another report's fix in this batch. Runtime not re-probed; no advice was bought or delivered.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-INFOVALUE` - get_value_of_information returns a code instead of throwing after a parcel sale. Source: `tools/registry/info-value.ts`. Test: `tests/unit/tools/enh-info-value.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | Medium | OPEN | `minTempC` is still persisted from `weather.forecast.point.tMinC` (`src/farmbench/tools/registry/info-advice.ts:621-623`) while weather/cold/frost truth is that same value (`:128-152`, `:522-524`), and `value = truth*(1+bias) + noise*(1-accuracy)*|truth|` (`src/farmbench/engine/info-network.ts:444-447`), so the exact error is recoverable; `forecast.point` (`info-advice.ts:797`, `:187-211`) and `adviceReads` (`:405`) also carry it. `FIX-INFOVALUE` is unrelated (parcel-sale throw). |
| F2 | Low | BY-DESIGN | `errorBand` is deliberately a coarse published-parameter scale, documented as "not an error bound" (`src/farmbench/engine/info-network.ts:403,410-411,427`; `lat.md/information-programs.md:15`), so reading it as a confidence interval is a misuse rather than a source defect. |
| NEW-01 | Low | DUPLICATE `prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/findings-and-fixes.md#F4` | The `infoView` in `src/farmbench/engine/observe.ts:3025-3074` still lists subscriptions/advice but no owned sensors or multipliers; the same gap is tracked as F4 (still OPEN) in the sensor-focused report, with sensors readable via `src/farmbench/tools/registry/info-value.ts:138` and tightening advice at `src/farmbench/tools/registry/info-advice.ts:543-548`. |
<!-- closure-pass:end -->
