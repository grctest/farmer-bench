# Stage 2: Guidance

Trace corn-after-soy vs corn-after-corn MRTN bands, soybean/alfalfa credits, cereal-rye immobilization and which credits are subtracted rather than merely reported.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_corn_mrtn_n_rate_band` (observe.ts:676), `get_soybean_nitrogen_guidance` (observe.ts:1488); engine `cornMRTNNitrogenBand`, `cornNitrogenRecommendation`, `authoritativeCreditedNRecommendation`.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | observe.ts read entries | source-verified | Pass |
| Executed | nutrient-recommendations.ts:572/454 | source-verified | Pass — live in observe and builder |
| Effective | nutrient-recommendations.ts:611-634 | source-verified | Pass — credits netted once |
| Observable | observe.ts:676 returns raw band | source-verified | Partial — V29-02 |
| Settled/durable | n/a advisory | source-verified | N/A |
| Repeatable | pure bands | source-verified | Pass |
| Dead metadata | constants :177/:214 | source-verified | V29-03 |

## Complete trace

- **Public tool/action and schema:** `get_corn_mrtn_n_rate_band` (`*`), `get_soybean_nitrogen_guidance` (`*`)
- **Registration and availability predicate:** Unique observe/* entries with phase `*`.
- **Handler / dispatcher validation & normalization:** `get_corn_mrtn_n_rate_band` calls `cornMRTNNitrogenBand(previousCropId)` directly (observe.ts:676).
- **Engine mutation:** `cornNitrogenRecommendation` nets credits once (nutrient-recommendations.ts:611-634); soybean credit is reported but not re-subtracted.
- **Scheduler / Night caller:** No Night caller; bands are constants.
- **Persisted state and invariants:** Credits derived from recorded rotation and soil tests.
- **Observation / alert / recovery:** Tool returns band, source, edition and evidenceStatus but not the credited rate.
- **Ledger / NAV settlement:** The builder charges `authoritativeCreditedNRecommendation` (registry-work-orders.ts:1113), not the raw band.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V29-02 — see [findings-and-fixes.md](findings-and-fixes.md).
- V29-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
