# Findings and fixes

Ranked by severity. Evidence is source-verified unless labelled otherwise. Runtime is not re-probed.

## High

### IC-61-1 - Release consumes a prepaid beneficial lot and still charges the full per-acre cash cost

- **Severity:** High (economically exploitable / wasted prepaid asset)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/beneficials.ts#releaseBeneficials`
- **Why:** When `options.lotId` names a matching inventory lot, the handler decrements one unit (`159-171`, `202`, `223-233`) but still computes and posts `costCents = max(1, round(acres * costCentsPerAcre))` to `crop_protection`/cash (`172-201`). The beneficial products are real catalog inputs (`src/farmbench/catalog/data/products/bee_supply.json:65-124`). The agent pays for the lot at purchase and then pays the full release cost again.
- **Exact fix:** When a matching lot is consumed, waive the input portion of the cash charge (keep any separately justified application labor), or price the release from the lot's own coverage and post only the incremental labor. Do not decrement a lot and charge its full per-acre input cost in the same call.
- **Positive regression:** Buy one `beneficial:lady_beetle` lot, release with `lotId`: cash falls only by the application/labor component, and the lot quantity falls by one.
- **Negative regression:** Release without a lot still posts the published per-acre cost, and an explicit `lotId` that does not match still returns `INSUFFICIENT_INVENTORY` before any ledger move.

## Medium

### IC-61-2 - Only the dominant pest guild can be suppressed, and the advisory claims suppression without pressure

- **Severity:** Medium (partial mechanic / materially misleading)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/agronomy.ts#fieldPestSuppression`; `src/farmbench/tools/registry/field-work.ts#release_beneficials`
- **Why:** Settlement passes `activePestIds = [settledProfile.id]` or `[]` (`src/farmbench/engine/agronomy.ts:1655-1660`). `cropRelevantBeneficialSuppression` then evaluates only that one guild. A release matched to a secondary guild that is present but not dominant returns 1 and changes nothing. Separately, the release response passes the profile's whole target list as `activePestIds` (`src/farmbench/tools/registry/field-work.ts:1756-1765`), so it can report a suppression below 1 even when none of those guilds is present.
- **Exact fix:** Pass all active pest ids (or the full pressure set) from `pestPressureComponents` into `fieldPestSuppression`. For the release response, compute suppression only from guilds with positive pressure, and return `null`/1 with an explanatory field when none are present.
- **Positive regression:** A field with a secondary present guild and a release targeting it shows a quality improvement; a field with no target pressure reports no suppression benefit.
- **Negative regression:** A release targeting a non-present guild does not suppress an unrelated present guild, and the no-release factor remains exactly 1.

## Low

### IC-61-3 - Active release view reports suppression for only the first target pest

- **Severity:** Low (observability drift)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`
- **Why:** Each row lists all `targetPestIds` but computes `suppression` with `beneficialFieldFactor(field, clock, profile.targetPestIds[0])` (`272-276`). For lacewing, which targets soybean aphid and corn rootworm, the displayed suppression is always tied to soybean aphid even on a corn field where only corn rootworm is relevant.
- **Exact fix:** Publish per-target suppression (a map keyed by pest id) or use the crop-relevant suppression authority for the field's current crop.
- **Positive regression:** A lacewing release on corn reports corn-rootworm suppression, not soybean-aphid suppression.
- **Negative regression:** A single-target lady-beetle release still reports its one target.
