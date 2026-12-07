# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — Medium — Weather advice read publishes the exact truth input (`minTempC`)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-advice.ts` (`invoke`), read field `minTempC` at `:621-623`; truth from `weatherAdviceGround` at `:104-153` consumed at `:522-524`; observation built at `:596`.
- Why: For topics `weather`, `cold` and `frost` the truth is `forecast.point.tMinC`. The same number is stored on the `AdviceRead` as `minTempC` and returned to the agent. The agent can compute `value - minTempC` exactly, which is the realized error the module documents as never published. `lat.md/information-programs.md#Advice and rumours` promises the published form omits truth. The value is also reachable from the free `get_weather_forecast`, so no engine state is newly exposed, but `get_advice` itself breaks its own guarantee.
- Exact fix: do not persist `minTempC` on the read; replace `:621-623` with a coarse, published-parameter-derived band, or drop the field entirely. If a frost gate needs a temperature, pass the already-public forecast through the same `sanitizedAdviceTopicData` allow-list instead of the exact point value.
- Positive regression scenario: buy a frost read on a seeded day; assert the returned object has no field equal to the truth used to build `observation.value`, and that `value - any published number` is not the exact error.
- Negative regression scenario: a price read still returns `value` and coarse `errorBand`, and a valid frost gate still reports `frostGate`/`frostRequiresOverride`/`frostQualityRisk`.

## F2 — Low — `errorBand` cannot be used as a confidence interval

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#adviceObservation` (`:451-460`), documented at `:403` and `:427`.
- Why: The band is a coarse scale from published parameters, not a bound on the noise envelope. An agent that treats `value ± errorBand` as an interval will sometimes exclude the truth. This is intentional anti-leak design but is a usability limit for decision-making.
- Exact fix: add an explicit `errorBandIsBound: false` field (or rename to `errorScale`) so the semantics are machine-readable, and document the recommended alternative (use `accuracy`/`bias` to discount rather than to bound).
- Positive regression scenario: assert the published object declares the band is not a bound.
- Negative regression scenario: no extra precision is added and the band is still not derived from the noise draw.

## Notes (no finding)

- `adviceQualityMultiplier` and `adjustedRiskRate` have live callers (`info-advice.ts:564-565`, `quote.ts:72`) and only adjust fidelity.
- `adviceSaleMemo` writes only `value±errorBand` into the ledger (`market-advice.ts:501-503`).
