# Stage 5 — Zone value

Question: is `zoneCropValues` consumed by scoring to produce NAV, or left as an unused reader?

## Source-verified chain

`src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:20-70` values each live zone stand with `growingCropValueCents(priced, zone.acres)` / `perennialStandValueCents(...)`, multiplied by `state.gridQuality.fields[fieldId].qDayByZone[zone.id] ?? qDay` (`:37,53-67`) clamped to [0,1]. It returns `null` when no zone stands exist, letting scoring fall back to the whole-field stand without double count.

Live caller: `src/farmbench/engine/scoring.ts#cropAssetValues:1097-1124` calls `zoneCropValues(state, field)` at `:1103` and uses the zoned totals when non-null; `cropAssetValues ← computeNav/scoring.ts` (`#computeNav:757`, `#scoreFarmRun:968`) → NAV breakdown and score.

## Runtime probe limitation [runtime-probed]

`nav.ts` built a synthetic realism state with one zone stand and `gridQuality` quality 1 vs 0.5. `computeNav` returned `growingCrops: null` for both, so **no NAV delta was observed**. The synthetic stand was not settled through the catalog pricers; this probe does not prove the NAV effect, and no such claim is made. The live caller chain is source-verified; the older audit's "test-only helper" claim is stale because `scoring.ts:1103` is production code.

## Fix

Add a seeded integration probe that plants a zone through the public tool, runs a Night close with a nonzero `qDayByZone` debit, calls `scoreFarmRun`, and asserts the growing-crop NAV delta. Keep zoneCropValues as the single zone-value authority.
