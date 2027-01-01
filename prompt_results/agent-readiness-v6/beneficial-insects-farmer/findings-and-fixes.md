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

## Implementation status (2026-12-30)

All nine findings were rechecked against the current tree, implemented at the root cause, and verified with targeted tests. No finding is left partially implemented and there are no blockers.

| Id | Severity | Status | Files / symbols changed | Verification evidence |
|---|---|---|---|---|
| BI-03 | High | **Implemented and verified** | `src/farmbench/engine/agronomy.ts#createAgronomySystem`: whole-field `fieldPestSuppression` now receives only `[settledProfile.id]` (matching the zoned path); removed the now-unused `pestProfileIdsForPressure` import. | `tests/unit/v6-beneficial-insects.test.ts`: "a release for a non-settled guild leaves the pest quality unchanged" and "a release for the settled guild lowers the pest quality" both pass. |
| BI-01 | Medium | **Implemented and verified** | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` writes down `valueCents` by the per-unit book value and zeroes value when the last unit leaves; `#releaseBeneficials` nets the cash charge against the consumed lot's book value and credits the `inventory` ledger account for that share. `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` rejects a zero-quantity beneficial lot carrying value. | `tests/unit/v6-beneficial-insects.test.ts` BI-01 tests (quantity 2/3600 → 1/1800; last unit → 0/0; missing, mismatched, and empty lots refuse without mutation; invariant throws). |
| BI-02 | Medium | **Implemented and verified** | `src/farmbench/engine/pests.ts#PEST_PROFILES`: `two_spotted_spider_mite` now covers `cut_flowers` and `sunflower_flowers`; new `western_flower_thrips` profile for those ornamentals. `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`: new `pirate_bug` targeting thrips; `#beneficialProvenanceId` maps it. Register rows added in `src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts`; product row `beneficial:pirate_bug` added to `src/farmbench/catalog/data/products/bee_supply.json`. | `tests/unit/v6-beneficial-insects.test.ts`: `manage_greenhouse action=beneficials` succeeds with `predatory_mite` on protected `cut_flowers`; `winter_wheat` still returns `INCOMPATIBLE_BENEFICIAL` before charging. `tests/apiary-economics.test.ts` passes (every beneficial profile has a catalog row). |
| BI-04 | Medium | **Implemented and verified** | `src/farmbench/engine/beneficials.ts#releaseBeneficials` now prices a release on `protectedCoverAcres(field)` when the field carries a protected structure (whole field otherwise). The disease credit in `src/farmbench/engine/agronomy.ts#createAgronomySystem` already scaled `greenhouseSettlementDiseaseFactor` by `protectedCoverShare(field)` at re-audit time and was confirmed, not changed. Intentional behavior change: a protected-field release now costs covered acres × rate. | `tests/unit/v6-beneficial-insects.test.ts`: 40-acre field with 1-acre greenhouse charges 1,800¢ (one covered acre), not 72,000¢; a humid 1-acre cover on 40 acres lowers settlement pest quality by the covered share (not the full-field factor). Existing `tests/unit/engine/greenhouse-climate.test.ts` F8 protects the disease-share readout. |
| BI-05 | Low | **Implemented and verified** | `src/farmbench/engine/greenhouse-climate.ts#activeGreenhouseBeneficialReleases` now requires the record's released year (`floor((releasedOrdinal - 1) / 365)`) to equal the current crop year, so December records winter-kill on Jan 1 like field releases. | `tests/unit/v6-beneficial-insects.test.ts`: day-100 release active through day 128 and gone day 129; a day-365 year-0 release is inactive on day 1 year 1. |
| BI-06 | Low | **Implemented and verified** | `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId` accepts a persisted high-water mark and uses `nextSequenceAfter`; `src/farmbench/engine/state/types.ts` adds optional `beneficialReleaseSequence`; `src/farmbench/engine/beneficials.ts#releaseBeneficials` persists the allocated sequence; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` validates it against live ids. | `tests/unit/v6-beneficial-insects.test.ts`: year-0 release `BEN-001`, year-1 release after pruning `BEN-002`, sequence persisted. Existing `tests/unit/v6-observation-schema.test.ts` id test passes. |
| BI-07 | Low | **Implemented and verified** | `src/farmbench/engine/agronomy.ts#fieldPestQuality`: `withBeneficials` short-circuits when `beneficialFactor === 1`, restoring bit-exact identity. | `tests/unit/v6-beneficial-insects.test.ts`: a factor-1 call returns exactly `0.9`, not `0.9000000000000001`. |
| BI-08 | Low | **Implemented and verified** | `src/farmbench/tools/registry-work-order-activation.ts`: production REI activation now builds its decision through `reiEntryOutcome` (single authority) and consumes `outcome.consequence`; removed the direct `reiOverrideConsequence`/block branching. | `tests/unit/v6-beneficial-insects.test.ts` BI-08 test: activation is blocked inside REI and a supervisor override succeeds with an illness notice and acknowledgement. |
| BI-09 | Low | **Implemented and verified** | `src/farmbench/engine/profit-opportunities.ts`: `beneficials` under `strictAvailability` now requires positive cash and at least one field passing `fieldHasBeneficialTarget`. | `tests/unit/v6-beneficial-insects.test.ts`: opening state (no crop) does not advertise; planted soybean with cash does advertise. |

### Intentional behavior changes

- Lot-backed releases no longer double-charge cash or leave stale inventory NAV: the release expense is split between `cash` (release cost minus the consumed unit's book value) and `inventory` (unit book value), and the lot's `valueCents` is written down proportionally.
- Protected-field beneficial releases are priced on covered acres (`protectedCoverAcres`), matching how protected effects scale to the covered share.
- A new optional state field `beneficialReleaseSequence` is written on a beneficial release; it is absent in states that never create a release, so no-release runs remain unchanged.
- New beneficial/pest profiles are provisional and register-tagged like the existing ones; `western_flower_thrips`/`pirate_bug` expand protected-crop coverage.

### Comparable artifacts

No golden/reference regeneration was run. `beneficialReleaseSequence` is only serialized after a release, and protected-field pricing only changes release cost on protected fields, so any fixed-seed golden that includes a beneficial release would change; no such golden was rewritten here.

