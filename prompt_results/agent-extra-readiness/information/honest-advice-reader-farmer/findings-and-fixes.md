# Findings and fixes — honest advice reader

Evidence type is noted per finding. No runtime probe was run (`bun` unavailable); all findings are **source-verified** with live-caller chains.

## HIGH-1 — `topic=heat` publishes the exact concealed truth as `heatIndex`

`src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround` line 120 computes `hot = dailyWeather(seed, day).tMaxC` and sets both `truth: hot` and `topicData: { heatIndex: hot, … }`. The invoke handler passes `truth` into `adviceObservation` (line 482) and then spreads `weather.topicData` into `data` (**line 624**). The agent can read the exact hidden value directly; the carefully coarse `errorBand` is bypassed. Source-verified caller chain: `get_advice → weatherAdviceGround → data.heatIndex`.

**Fix:** delete `heatIndex` from `topicData` (keep `heatRisk: hot >= 32`), or replace it with a coarsened bucket `heatBandC: Math.floor(hot / 2) * 2`. Add a regression assertion that no field of the `get_advice` response equals `dailyWeather(seed, day).tMaxC` exactly.

## LOW-2 — `value` is a biased point estimate of truth

`src/farmbench/engine/info-network.ts#adviceObservation` returns `value = truth × (1 + bias) + noise × spread × |truth|`. Because `bias` and `accuracy` are published, `value/(1+bias)` approximates truth; noise still prevents an exact solve, and the 0.25-unit band is coarse, so this is not an algebraic reconstruction. It is a residual statistical channel if an agent averages many reads of a slowly moving truth.

**Fix:** round `value` into published buckets (e.g. 0.25 units) the same way `errorBand` is bucketed, so no point estimate carries fine-grained truth information.

## LOW-3 — weather point forecast bypasses the fidelity chain

`info-advice.ts#publishedForecast` narrows only the p10/p90 bands; `forecast.point` and the persisted `AdviceRead.minTempC` (line 507-509) carry the un-tightened seeded point estimate. This is a forecast, not the exact `truth` argument, but it is a second high-fidelity channel that does not respect the published multiplier.

**Fix:** publish only the tightened `confidence` intervals for paid weather reads, or round `point` to the same coarse grid as the advice band before returning it.
