# Verification

## Evidence setup

- Seed: 42. Ruleset: current (`realism_v1`). Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, check chain, model provider or lat CLI.
- Evidence classes: source-verified only.

## What was verified

- Non-finite / unsafe integer refusal in canonical encoding: `core/canonical.ts:98-108`.
- Safe-integer money helpers: `core/money.ts:17-42`.
- Zero-area denominators guarded: `spatial/layers.ts:221-232`, `soil-variable-rate.ts:246-249`,
  `soil.ts:1580`, `field-zones.ts:188,269,285`.
- Zero-head divisions guarded: `livestock-cohorts.ts:503,630`.
- Ajv configuration (strict number mode): `catalog/validate.ts:18`.
- Generated numeric fragments lack integrality/bounds: `input-schema-fallbacks.ts:994-995`,
  `1408-1431`.
- NAV assembly has no terminal assertion: `engine/scoring.ts:674-760`.
- Tool result-code registry exists: `tools/tool-codes.ts:31-56`.

## What was not verified

- No degenerate tool calls were executed (runtime not re-probed).
- No zero-acre harvest or empty-herd scenario was run end to end.
- Ajv behavior on `NaN` was read from configuration, not executed.

## Search queries used

- `rg -n "Number\\.isFinite|isFinite\\(|Number\\.isNaN|Number\\.isSafeInteger" src/farmbench`
- `rg -n "/ *(totalAcres|acres|areaAcres|head|headCount|heads)\\b" src/farmbench/engine`
- `rg -n "new Ajv|strict|allErrors|coerceTypes" src/farmbench/catalog/validate.ts`
- `rg -n "function assembleNav|function collectRawSums|function navCore" src/farmbench/engine/scoring.ts`

## Evidence summary

Non-finite values are refused at the hash and money layers, zero divisors are guarded, and
the remaining gap is schema-boundary typing of numeric arguments plus a missing terminal NAV
assertion. Verdict: **Partially functional**, Medium 1, Low 1.
