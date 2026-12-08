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
- **Corrected scope (source-verified):** the lot is consumed even when `lotId` is omitted - `lotIndex` matches any lot of the beneficial product (`src/farmbench/engine/beneficials.ts:160-164`) - so the double charge applies to every release while a matching lot exists, not only explicit-lot releases. `consumeBeneficialLot` also decrements quantity without pro-rating `valueCents` (`:223-233`), so inventory/NAV keeps the full value of a partly or fully consumed lot.
- **Improved fix:** keep the documented auto-consumption of a matching lot (`lat.md/precision-agronomy.md:67`) but consume through `consumeInventoryQuantity` (prorates value and removes empty lots) and waive the input portion of the cash charge whenever a lot is consumed. Regression additions: after consuming the last unit, a lotId-less release succeeds at the cash price; a zero-quantity leftover lot never blocks the cash path; partial consumption leaves value proportional to the remaining quantity.

## Medium

### IC-61-2 - Only the dominant pest guild can be suppressed, and the advisory claims suppression without pressure

- **Severity:** Medium (partial mechanic / materially misleading)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/agronomy.ts#fieldPestSuppression`; `src/farmbench/tools/registry/field-work.ts#release_beneficials`
- **Why:** Settlement passes `activePestIds = [settledProfile.id]` or `[]` (`src/farmbench/engine/agronomy.ts:1655-1660`). `cropRelevantBeneficialSuppression` then evaluates only that one guild. A release matched to a secondary guild that is present but not dominant returns 1 and changes nothing. Separately, the release response passes the profile's whole target list as `activePestIds` (`src/farmbench/tools/registry/field-work.ts:1756-1765`), so it can report a suppression below 1 even when none of those guilds is present.
- **Exact fix:** Pass all active pest ids (or the full pressure set) from `pestPressureComponents` into `fieldPestSuppression`. For the release response, compute suppression only from guilds with positive pressure, and return `null`/1 with an explanatory field when none are present.
- **Positive regression:** A field with a secondary present guild and a release targeting it shows a quality improvement; a field with no target pressure reports no suppression benefit.
- **Negative regression:** A release targeting a non-present guild does not suppress an unrelated present guild, and the no-release factor remains exactly 1.

Re-verified (source-verified): settlement still passes only `[settledProfile.id]` (`src/farmbench/engine/agronomy.ts:1655-1660`), and the release response still passes the profile's whole target list into `cropRelevantBeneficialSuppression` (`src/farmbench/tools/registry/field-work.ts:1759-1764`), which narrows to crop-relevant ids but performs no presence check (`engine/beneficials.ts:335-357`). The fix as written is valid.

## Low

### IC-61-3 - Active release view reports suppression for only the first target pest

- **Severity:** Low (observability drift)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`
- **Why:** Each row lists all `targetPestIds` but computes `suppression` with `beneficialFieldFactor(field, clock, profile.targetPestIds[0])` (`272-276`). For lacewing, which targets soybean aphid and corn rootworm, the displayed suppression is always tied to soybean aphid even on a corn field where only corn rootworm is relevant.
- **Exact fix:** Publish per-target suppression (a map keyed by pest id) or use the crop-relevant suppression authority for the field's current crop.
- **Positive regression:** A lacewing release on corn reports corn-rootworm suppression, not soybean-aphid suppression.
- **Negative regression:** A single-target lady-beetle release still reports its one target.

Re-verified (source-verified): `activeBeneficialReleaseView` still computes `suppression` from `profile.targetPestIds[0]` (`src/farmbench/engine/beneficials.ts:272-276`).

## New findings (enhancement pass)

### NEW-01 - An exhausted beneficial lot is left at zero quantity and blocks later releases

- **Severity:** Medium (hidden state / material agent friction)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/beneficials.ts#releaseBeneficials` (160-171), `#consumeBeneficialLot` (223-233)
- **Why:** consuming the last unit writes `quantity: 0` instead of removing the lot (`:231`). On the next release without an explicit `lotId`, `findIndex` matches that zero-quantity lot first (`:160-164`) and the `lot.quantity >= 1` guard rejects with `INSUFFICIENT_INVENTORY` (`:169-171`), even though the agent intended the normal cash path. No tool removes an inventory lot, so the product is permanently blocked for lotId-less releases; `valueCents` also stays at its pre-consumption value, overstating NAV.
- **Exact fix:** remove lots that reach zero in `consumeBeneficialLot` (or filter `quantity >= 1` in the `findIndex`) and pro-rate `valueCents` on partial consumption; keep the documented auto-consumption of a matching lot but never let a spent lot block the cash path.
- **Positive regression:** consume the last unit, then release the same beneficial without `lotId`: the release succeeds at the published cash cost and the zero lot is gone.
- **Negative regression:** an explicit `lotId` naming an exhausted lot still returns `INSUFFICIENT_INVENTORY`, and a release with a valid lot still consumes exactly one unit.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| IC-61-1 | Corrected (scope broadened: auto-consumption without `lotId`; value not pro-rated) |
| IC-61-2 | Confirmed (source-verified) |
| IC-61-3 | Confirmed (source-verified) |
| NEW-01 | New (Medium) |

Counts: confirmed 2, corrected 1, invalidated 0, new 1.

Fix assessments: IC-61-1 needs improvement (Improved fix above); IC-61-2 valid as written; IC-61-3 valid as written; NEW-01 carries its own fix above.
