# 02 - Degenerate domain inputs

Prompt criteria 1-3: zero-acre harvest, empty herd and zero divisors must not
mint negative/non-finite values or divide by zero.

## Zero-acre field

`engine/scoring.ts#environmentalQualityBreakdown` bounds acres and skips
non-positive fields (`const acres = bounded(field.acres, 0, ...); if (soil ===
undefined || acres <= 0) continue;`, 582-583). `cropAssetValues` (1462-1499)
multiplies the stand mark by acres, so a zero-acre stand is worth zero, and it
discards any non-safe-integer mark. Runtime probe: a state with every field at
`acres: 0` produced NAV `22,543,000c`, a safe integer, and
`reconcileNavBreakdown(...).balanced === true`.

Harvest residue divides by `field.acres` only when `recoveredStrawKg > 0`
(`crop-completion-harvest.ts` 421); recovered straw is itself
`floor(harvestResidueKgHa * field.acres * fraction / 2.47105)` (1629-1633), so
at zero acres the numerator is zero and the division is skipped. Harvested
yield is a product, never a quotient (`engine/yield.ts#harvestedYield`, 76-87).

## Empty herd

`engine/livestock-value.ts#removeHeadAndValue` (140-158) validates head as a
non-negative safe integer, returns the herd untouched for `requestedHead === 0`,
and never divides by herd head. Runtime probe on a zero-head herd:
`removeHeadAndValue(herd, 0)` returned `headRemoved: 0`,
`valueRemovedCents: 0`; `removeHeadAndValue(herd, 5)` capped at the head count
(`headRemoved: 0`) and wrote the remaining book value to zero - no `NaN`.

## Zero area denominator

`engine/housing-grazing.ts#stockingDensityAuHa` (142-151) rejects non-finite or
non-positive pasture acres with `RangeError: pasture acres must be finite and
positive` before dividing (runtime probe: 0 and -5 both throw).

## Zero GDD divisor (the one soft spot)

`engine/crop-valuation.ts#growingCropValueCents` (42-67) computes
`Math.min(1, stand.gddAccrued / stand.gddTarget)` (48) with no guard. With
`gddAccrued = 0, gddTarget = 0` the probe returned `NaN`.

- `createCropStand` rejects a non-positive target (`phenology.ts` 36) and the
  invariant hub rejects `!Number.isFinite(gddTarget) || gddTarget <= 0`
  (`invariants.ts` 1082-1085), so committed state cannot carry it.
- The whole-field NAV path neutralizes it (`cropAssetValues` keeps only safe
  integers), but `engine/realism/zone-nav.ts#zoneCropValues` (63) adds
  `Math.round(growingCropValueCents(...) * factor)` unguarded: the probe's zone
  path returned `{ growing: NaN }` and `computeNav` then threw
  `RangeError: NAV bucket growingCrops must be a safe integer`.

So the fold fails closed, but with a generic bucket error rather than a
specific degenerate-input code.

## Unsafe / fractional tool arguments

`runner/tool-validation.ts#validateToolArgs` compiles the declared schema with
`catalog/validate.ts#sharedAjv` (`new Ajv({ allErrors: true, strict: true })`,
line 13). Runtime probe against `borrow_operating_line`:

| Argument | Schema result |
|---|---|
| `amountCents: NaN` | rejected (`must be number`, AJV `strictNumbers`) |
| `amountCents: Infinity` | rejected |
| `amountCents: 2**53` | **accepted** |
| `amountCents: 1.5` | **accepted** |

The shared fallback vocabulary declares money args as plain `{ type: 'number' }`
(`input-schema-fallbacks.ts#toolArgSchema`, 1841-1859: `amountCents` falls into
`NUMERIC_TOOL_ARGS` at 1849), and the hand-written wrapper schema for
`borrow_operating_line` reuses it through
`registry/schema-extras.ts#schemaWithExtraArgs` (17-43). The schema boundary
therefore does not enforce safe integers. The handler does: `registry/finance.ts`
378-385 checks `Number.isSafeInteger(amount)` and returns `VALIDATION_ERROR`
with the offending value. Containment depends on each handler repeating the
guard. `tools/input-schema-fallbacks.ts#schemaRolloutReport` (1893-1926) and
`#toolSchemaStatus` (1883-1891) track which tools have schemas at all;
`FARMBENCH_STRICT_SCHEMAS=1` only rejects schemaless tools.
