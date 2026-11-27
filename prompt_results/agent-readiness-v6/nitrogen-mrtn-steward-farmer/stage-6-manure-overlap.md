# Stage 6: Manure overlap

Where reachable, trace apply_manure species/profile units, incorporation/volatilization, setbacks and compliance and check double counting against the MRTN readout.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`apply_manure` registered in manure.ts with domain `field_work`, phase `*`; engine helpers in manure-application.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | manure.ts#manureToolEntries apply_manure | source-verified | Pass |
| Reachable | requires reachable manure inventory/domain | source-verified | Pass |
| Executed | manure-application.ts#calculateManureNutrients:456 → manure.ts:400 | source-verified | Pass |
| Executed | #manureIncorporationTiming:701 → manure.ts:575 | source-verified | Pass |
| Effective | #manureVolatilizationLossFraction:313 → :496 | source-verified | Pass |
| Settled/durable | one nutrient ledger | source-verified | Pass |
| Observable | get_manure_applications | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `apply_manure` (`*`) is the single public mutation (manure.ts).
- **Registration and availability predicate:** Reachable only with manure inventory in the recorded opening; noted as a reachability limit.
- **Handler / dispatcher validation & normalization:** Tool computes nutrients, incorporation and volatility before mutating soil.
- **Engine mutation:** One nutrient ledger; `manureLbNPerAcre` netted once in `authoritativeCreditedNRecommendation`.
- **Scheduler / Night caller:** Compliance records persisted; no separate Night credit.
- **Persisted state and invariants:** Manure invariants validated.
- **Observation / alert / recovery:** `get_manure_applications` exposes records.
- **Ledger / NAV settlement:** No duplicate manure/legume/test credit; MRTN nets manure once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
