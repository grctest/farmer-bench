# Findings and fixes — soil-test → nitrate credit → recommendation (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening with a planted corn field, 365-day horizon; no runtime success claimed.

## STN-01 — Authoritative recommendation ignores the measured nitrate credit [High]

- **Evidence**: `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts:454`) wraps `cornNitrogenRecommendation`, whose `soilNitrateLbNPerAcre` is an optional caller input defaulted to `0` (`:597`). Its only production caller is `tools/registry-work-orders.ts:1113`, which passes `{ previousCropId: 'corn' }` — a corn-on-corn warning branch — so the credit is never supplied. The only consumer of the state-derived `soilTestNitrateCredit` is the advisory band in `tools/registry/observe.ts:750-759`. `lat.md/precision-agronomy.md#Soil testing` confirms no `fertilise_field` path reads the test record.
- **Impact**: the three-entity seam's core promise fails: the measured N is credited to soil at Night and disclosed in an advisory band, but the "authoritative" credited rate is computed without it. An agent following the authoritative helper under-applies after a valid high-nitrate test, and cannot detect the seam from the order surface.
- **Exact fix**: in `src/farmbench/tools/registry-work-orders.ts` resolve the latest available test on the field (as `observe.ts:741-757` does), compute `soilTestNitrateCredit(...).creditedKgHa * KG_HA_TO_LB_ACRE`, and pass `soilNitrateLbNPerAcre` into `authoritativeCreditedNRecommendation` in the fertilizer branch; ignore any caller-supplied nitrate value and echo it in `ignoredArgs`. Apply the same wiring in `observe.ts#get_corn_mrtn_n_rate_band` so the advisory band and the authoritative helper share one credit source.
- **Positive regression**: with an available, non-invalidated test, `authoritativeCreditedNRecommendation({...stateDerived}).creditLbNPerAcre` includes `soilNitrateLbNPerAcre > 0` and equals the band's disclosed `soil_test_nitrate` adjustment.
- **Negative regression**: with no completed test, an invalidated test, or a caller-supplied `soilNitrate`, the authoritative credit is `0` and the caller value appears in `ignoredArgs`; the rate equals the uncredited MRTN midpoint.

## STN-02 — Sample handler is a second credit writer [Medium]

- **Evidence**: `tools/registry/field-work.ts:912-955` computes `nitrateCredit` when `!replay && resultsAvailable` and applies `creditedKgHa` to `candidate.soil` immediately. `settleSoilTestNitrateCredits:514` is a separate writer. Today the immediate path is unreachable for a newly sampled test (`availableAt` is 1–3 business days ahead) and replay sets `nitrateCredit = null`, so no double-credit is observed — but the writer has no stamp check.
- **Impact**: any future state with a pre-dated `availableAt` (replay/import/migration) would credit the same test twice: once at request, once at Night.
- **Exact fix**: remove the `applyNutrientFlux` block from `request_soil_test` and keep only `appliedNitrateCreditKgHa: 0` plus `resultAvailable` in the response; route all credit through `settleSoilTestNitrateCredits`.
- **Positive regression**: an available test at request time posts no immediate soil change and is credited exactly once at the next Night.
- **Negative regression**: a replayed request with the same `testId` adds no soil N and no second `nitrateCreditSettlement`.

## STN-03 — Settlement coupled to strip-trial Night pass [Medium]

- **Evidence**: `settleSoilTestNitrateCredits` is called only from `engine/strip-trials.ts#settleStripTrialsNight:307`; that function returns early when the info-network seam is absent (`:309`), but the credit call precedes the early return, so standard runs are safe today. The coupling is still to a subsystem named for a different mechanic.
- **Impact**: a future reordering or guard placed ahead of line 307 would silently stop all nitrate credits, with no failure signal.
- **Exact fix**: invoke `settleSoilTestNitrateCredits(next)` directly in `src/farmbench/engine/finance-system.ts` `createFinanceSystem` night pipeline (before `settleStripTrialsNight`) and remove the call from `strip-trials.ts`.
- **Positive regression**: with no strip trials present, a completed soil test still settles exactly once at Night.
- **Negative regression**: disabling strip trials entirely does not change the credit amount or the `nitrateCreditSettlement` stamp.

## Now-fixed / resolved (no longer reproducing as defects)

- Measurement authority is state-bound: `createSoilTestRecord` derives composites from `field.soil`; no caller nitrate input exists.
- Freshness weighting and fail-closed invalidation are live (`soilTestNitrateCredit:476-511`).
- One-shot settlement with durable stamp and invariant validation is live (`settleSoilTestNitrateCredits`, `assertSoilTestRecord:640`).
- Observation discloses the credit with a specific enabling tool (`observe.ts:750`).

## Non-findings / verified-correct boundaries

The 30-day half-life applies only under active growth (`field.cropStand !== undefined`), turnaround skips weekends on the no-leap calendar, and `settleSoilTestNitrateCredits` skips non-positive credits. Runtime dispatcher success and economics are **not verifiable** under this source-only audit.
