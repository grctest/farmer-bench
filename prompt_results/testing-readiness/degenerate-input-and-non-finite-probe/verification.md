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

## Enhancement pass

Re-verified every material claim against current source, not just the two findings:

- Hash refusal: `core/canonical.ts:98-108` (non-finite and unsafe-integer throws) and
  `canonicalHash` `:56-64` - confirmed.
- Money helpers: `core/money.ts:17-42` (safe-integer and non-negative checks) - confirmed.
- Zero-area guards: `spatial/layers.ts:217-233`, `soil-variable-rate.ts:246-249`,
  `soil.ts:1580`, `field-zones.ts:188,269,285` - confirmed.
- Zero-head guards: `livestock-cohorts.ts:503,624-630`; downstream per-head sites
  `livestock-nutrition.ts:571,783` are guarded; herd health bounds are enforced at
  `state/invariants-livestock.ts:329-331` - confirmed.
- Schema boundary: `input-schema-fallbacks.ts:994-995,1089-1180,1413-1431`; Ajv
  `catalog/validate.ts:18`; boundary rejection `runner/tool-validation.ts:106-157` -
  confirmed.
- NAV assembly: `engine/scoring.ts:674-760` has no terminal finite/safe assertion -
  confirmed.

What could not be verified: Ajv's strict-number rejection of `NaN`/`Infinity` was read from
configuration, not executed; no degenerate tool call or end-to-end scenario was run (no
runtime probe authorized).

Queries used: `grep healthPct src/farmbench/engine/state/invariants-livestock.ts`;
`grep quantityKg|acres|amountCents src/farmbench/tools/input-schema-fallbacks.ts`; reads of
`core/canonical.ts`, `core/money.ts`, `engine/scoring.ts:620-799`,
`tools/input-schema-fallbacks.ts:960-1449`, `runner/tool-validation.ts:90-163`,
`catalog/validate.ts:1-40`, `tools/tool-codes.ts:1-70`,
`engine/livestock-cohorts.ts:495-639`, `engine/spatial/layers.ts:210-244`,
`engine/soil-variable-rate.ts:235-264`, `engine/soil.ts:1565-1594`,
`engine/field-zones.ts:175-294`, `engine/livestock-nutrition.ts:555-594,770-799`,
`engine/workforce.ts:60-89`, `engine/state/invariants.ts:105-164`,
`engine/state/invariants-extra.ts:160-189`.

Evidence-class summary: source-verified only. No committed-artifact, runtime-probed or
historical claims were added; runtime not re-probed (seed 42, current ruleset, "standard
diversified farm", 365 days if it had been run).
