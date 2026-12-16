# Verification record: soil test → nitrate credit → recommendation

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/soil-test.ts` (`soilTestTurnaroundDays` `:318`; `createSoilTestRecord` `:353`; `soilTestResultAvailable` `:441`; `soilTestAgeDays` `:465`; `soilTestNitrateCredit` `:485`; `settleSoilTestNitrateCredits` `:528`)
- `src/farmbench/engine/nutrient-recommendations.ts` (`authoritativeCreditedNRecommendation` `:463-483`)
- `src/farmbench/tools/registry/field-work.ts` (`soil_test` `:1033-1192`)
- `src/farmbench/tools/registry/observe.ts:771`, `:953`
- `src/farmbench/tools/registry-work-orders.ts:1452`
- `src/farmbench/engine/strip-trials.ts:333`

## Limits

- No 365-day run proves repeatability or economics.
- The double-credit path was derived from source arithmetic, not exercised.
