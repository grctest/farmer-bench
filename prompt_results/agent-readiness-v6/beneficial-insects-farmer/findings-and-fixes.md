# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/61-beneficial-insects-farmer.md`.

Method: static source verification only. Evidence class `source-verified`; runtime behaviour was not re-probed. No source, test, catalog, config or `lat.md/` files were modified.

## Open findings

### BI-03 — High — Cross-guild beneficial suppression leaks into settlement; read and settlement disagree

- **Evidence:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `fieldPestSuppression(field, cropId, clock, pestProfileIdsForPressure(cropId, rawComponents, …))`. Because `pestPressureComponents` with no profile starts from the positive baseline `{weeds:0.1, insects:0.08, disease:0.05}`, `pestProfileIdsForPressure` returns *every* non-provisional crop guild. `cropRelevantBeneficialSuppression` reduces to the minimum factor over those guilds; `fieldPestQuality` then applies that single scalar via `withBeneficials` to the selected profile's quality. A release targeting `corn_rootworm` therefore reduces the quality loss of `waterhemp` or `gray_leaf_spot`. `scout_field` (`beneficialFieldFactor(field, clock, profile.id)`) and the zoned path (`fieldPestSuppression(..., [zoneProfile.id])`) use only the selected guild, so they report no effect where whole-field settlement applies one.
- **Fix:** In `createAgronomySystem` (whole-field branch), pass only `[settledProfile.id]` to `fieldPestSuppression` (matching the zoned path), or make suppression explicit per guild and combine the resulting per-guild qualities instead of one crop-wide scalar. Align `pestProfileIdsForPressure` usage with `fieldPestSuppression` so reads and settlement agree.
- **Positive regression:** Sow a soybean field whose selected profile is `waterhemp`; release `lady_beetle` (targets `soybean_aphid`). Settlement pest quality is unchanged (factor 1) and `scout_field` reports suppression 1.
- **Negative regression:** On a soybean field whose selected profile is `soybean_aphid`, release `lady_beetle`; both `scout_field` and the agronomy tick show the same factor < 1 and improved pest quality.

### BI-01 — Medium — Lot-backed release double-charges and does not write down lot value

- **Evidence:** `src/farmbench/engine/beneficials.ts#releaseBeneficials` posts a full `crop_protection`/`cash` debit of `round(acres × costCentsPerAcre)` and then calls `consumeBeneficialLot`, which only decrements `quantity`. `lot.valueCents` is left at the pre-consumption amount, and `src/farmbench/engine/scoring.ts#collectRawSums` sums `lot.valueCents` into NAV. Separately, `order_input` already paid cash at order time (`src/farmbench/engine/input-market.ts#placeInputOrder`, prepaid→inventory at delivery), so a lot-backed release pays twice. The existing test only asserts the quantity decrement.
- **Fix:** In `consumeBeneficialLot`, proportionally reduce `valueCents` by the per-unit book value (`Math.round(lot.valueCents / lot.quantity)` or store a unit cost); and make `releaseBeneficials` price the cash charge net of the consumed lot's book value (or document and enforce that a supplied lot replaces the cash charge). Add an invariant that a beneficial lot with `quantity === 0` carries `valueCents === 0`.
- **Positive regression:** Inventory lot quantity 2, `valueCents` 3,600 → after one lot-backed release, quantity 1 and `valueCents` 1,800; NAV drops by 1,800.
- **Negative regression:** A release with an insufficient/mismatched lot returns `INSUFFICIENT_INVENTORY` and leaves quantity and `valueCents` untouched.

### BI-02 — Medium — Under-cover release is dead for typical greenhouse crops

- **Evidence:** `BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`) targets only `soybean_aphid`, `corn_rootworm` and `two_spotted_spider_mite`. `beneficialTargetsCrop` intersects those with `cropRelevantPestIds(cropId)` from `PEST_PROFILES`, whose `cropIds` cover only corn/corn_early/soybean among the pest guilds. `manage_greenhouse action=beneficials` calls `beneficialTargetsCrop` before charging, so a protected `cut_flowers` (or any other crop without a targeted pest profile) gets `INCOMPATIBLE_BENEFICIAL` for every beneficial.
- **Fix:** Add pest profiles for protected crops (e.g. two-spotted spider mite / thrips on `cut_flowers` and other ornamentals) and matching beneficial profiles, or scope the tool description and `fieldHasBeneficialTarget`/profit-opportunity hints to corn/soybean-only.
- **Positive regression:** `manage_greenhouse action=beneficials` on an enabled protected `cut_flowers` field with a published beneficial target succeeds and charges once.
- **Negative regression:** A crop with no targeted guild returns `INCOMPATIBLE_BENEFICIAL` before any ledger move.

### BI-04 — Medium — Greenhouse disease credit and release pricing ignore `protectedCoverShare`

- **Evidence:** `createAgronomySystem` sets `diseaseFactor = greenhouseSettlementDiseaseFactor(...) * (1 + 0.5*infectionPressure)` for the whole field whenever `field.greenhouseClimate !== undefined`; `withDisease(quality)` divides the whole-field quality by it. The release price in `releaseBeneficials` uses `field.acres` rather than `protectedCoverAcres`. `src/farmbench/engine/protected-cultivation.ts#protectedCoverShare` documents that protected effects must scale to the covered footprint.
- **Fix:** Scale both the climate disease multiplier and the green-house release cost to `protectedCoverShare(field)` (e.g. `diseaseFactor = 1 + (raw − 1) * share`; cost `= round(protectedCoverAcres(field) × rate)`), or restrict climate seams to fields entirely under cover.
- **Positive regression:** 40-acre field with a 1-acre greenhouse: the disease multiplier moves by 1/40 of the full-cover value and the release costs one covered acre.
- **Negative regression:** A field without a protected structure is completely unchanged (`diseaseFactor = 1`).

### BI-05 — Low — Greenhouse release records survive the crop-year rollover

- **Evidence:** `activeGreenhouseBeneficialReleases` compares absolute `clock.yearIndex * 365 + clock.day` against `releasedOrdinal`/`expiresOrdinal`, while field releases use `isActiveBeneficialRelease` with `releasedYearIndex === clock.yearIndex`. A 28-day greenhouse record created in late December remains active on Jan 1 and still counts toward the cap and `greenhouseDiseaseFactor`.
- **Fix:** Key greenhouse release records by `(yearIndex, day)` like field releases, or expire at day 365/`yearIndex` change; update `releaseGreenhouseBeneficials` and `activeGreenhouseBeneficialReleases` together.
- **Positive regression:** A release on day 365 year 0 is inactive on day 1 year 1; a new greenhouse release succeeds under the cap.
- **Negative regression:** A release on day 100 with 28-day persistence stays active through day 128 and inactive on day 129.

### BI-06 — Low — Release IDs can be recycled after pruning

- **Evidence:** `releaseBeneficials` writes `[...active, release]`, pruning inactive/prior-year records. `uniqueBeneficialReleaseId` delegates to `uniquePrefixedId` (`src/farmbench/core/ids.ts`), which derives the next id only from the retained list (no persisted high-water mark), unlike `nextSequenceAfter`. A season that ends with only `BEN-001` followed by a new release after pruning can mint `BEN-001` again.
- **Fix:** Track a persisted beneficial release high-water mark (or use `nextSequenceAfter` with one) and use it in `uniqueBeneficialReleaseId`; or retain prior records in a bounded history.
- **Positive regression:** Releases in year 0 and year 1 get distinct ids even after pruning.
- **Negative regression:** Two releases within the same active set still get distinct ids.

### BI-07 — Low — `withBeneficials` is not a floating-point identity at factor 1

- **Evidence:** `fieldPestQuality` defines `withBeneficials = (q) => Math.max(0, 1 - (1 - q) * beneficialFactor)` and applies it unconditionally. With `beneficialFactor === 1`, `1 - (1 - q)` differs from `q` for many values (e.g. `1 - (1 - 0.1) !== 0.1`). The doc claims "runs without releases are bit-identical".
- **Fix:** Short-circuit `if (beneficialFactor === 1) return quality;` before the arithmetic.
- **Positive regression:** For a field with no releases, `fieldPestQuality` returns the exact same number as the pre-beneficial formula (bit-identical).
- **Negative regression:** A release still reduces the loss mathematically as `1 - (1 - q) * f`.

### BI-08 — Low — `reiEntryOutcome` has no production caller

- **Evidence:** `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` is referenced only by tests; production enforcement uses `reiEntryBlocked` in `src/farmbench/engine/application-constraints.ts` and `src/farmbench/tools/registry-work-order-activation.ts`.
- **Fix:** Either remove/relabel the exported helper as test-only, or route production activation through `reiEntryOutcome` so one authority owns the REI decision.
- **Positive regression:** Production activation during REI is blocked (existing behaviour) and the helper's behaviour matches it.
- **Negative regression:** A call after the REI expires proceeds.

### BI-09 — Low — Beneficials profit opportunity is always advertised

- **Evidence:** `src/farmbench/engine/profit-opportunities.ts` returns `true` for `beneficials` when `strictAvailability !== true || (fields.length > 0 && cash > 0)`; `strictAvailability` defaults to `false`, so the opportunity appears even when no field has a crop or a target guild (and the eventual release fails `NO_ACTIVE_CROP` / `INCOMPATIBLE_BENEFICIAL`).
- **Fix:** Gate the opportunity on at least one field having a crop whose crop/pest set intersects a beneficial target (reuse `fieldHasBeneficialTarget` / `beneficialTargetsCrop`).
- **Positive regression:** Opening state (no crop) does not advertise the beneficials opportunity under strict availability.
- **Negative regression:** A planted soybean field with cash advertises it.

## Resolved items (confirmed, not re-reported as open)

- H-61-1: `cropRelevantBeneficialSuppression` exists and returns exactly 1 for a crop with no relevant guild / no active release; the crop-wide catalog minimum is gone.
- M-61-2: `BENEFICIAL_PROFILES` and active releases are published on `buildObservation` (`catalogues.beneficials`, `beneficialReleases`).
- M-61-3: `releaseBeneficials` counts only active releases before the cap (`releases.filter(isActiveBeneficialRelease)`).
- M-61-1 / L-61-2: greenhouse release count is recomputed nightly from dated records (`advanceGreenhouseNight`); the field status/zone paths pass the selected guild (`[zoneProfile.id]` / `profile?.id`).

## Notes

- Prior report contents were replaced; this pass re-derived all findings from the current tree.
- No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run, per instruction.

