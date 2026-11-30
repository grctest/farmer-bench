# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must reward synchronising sensitive stages with light and thermal time through yield.

## What works

- A paired counterfactual is published for `sunlight-day-length-farmer`: seed 3, metric `nav`, delta **1,600,000**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]

## What is broken or missing

- **S-05 (High):** no light-driven profit proof. `cropLens('sunlight-day-length-farmer', 'growing crops yield', 160, 60, ['long-days','short-days'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:747-750`) injects a yield number the engine never produced from light; the delta is an artifact of the injected 160 vs 60 bu/ac. Seeds 1/2/3 are all `profitable:false` in the reference artifact. [committed-artifact][source-verified]
- **S-02 (Critical):** even with real mechanics, a winter-wheat light strategy cannot produce a mature saleable lot in-year ([runtime-probed] 249/1650 GDD). [source-verified]

## How to fix

Implement S-01 and S-02, then run a real long-day-vs-short-day driver that changes planting date and observed light, publish its NAV band, and establish a profitable fixed seed.

## Previously reported — now resolved

Predicted flowering day is derived and published; chill is cumulative and irreversible; `get_field_status` publishes vernalization state; solar generation is seeded/cloud-coupled/Ames-anchored and `solarMjToday` is observed. [source-verified]

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:747-750` still uses `cropLens('sunlight-day-length-farmer', ..., 160, 60, ['long-days','short-days'])`, injecting yield rather than pricing real light, and no light-sensitive crop matures in-year (F2). No profitable reference seed is published.
