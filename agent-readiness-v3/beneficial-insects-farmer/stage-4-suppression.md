# Stage 4 — Suppression

Do field pest-quality factors scale damage down while a release is active, including under cover?

## Intended behavior

`lat.md/crops.md#Yield and harvest` says yield is potential reduced by pests and that `fieldPestQuality` feeds pest pressure; `lat.md/precision-agronomy.md#Beneficial insects` says `beneficialFieldFactor` scales pest damage in `fieldPestQuality` while remaining neutral without releases. `lat.md/crops.md#Greenhouse climate and IPM` describes an under-cover climate and IPM loop with `greenhouseDiseaseFactor` and beneficial releases shown by `manage_greenhouse status`.

## What works now

- `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:247`) applies the factor as `withBeneficials(quality) = 1 - (1 - quality) * beneficialFactor` (`src/farmbench/engine/agronomy.ts:273`). The agronomy tick passes `beneficialFieldFactor(field, completedClock)` at `src/farmbench/engine/agronomy.ts:819`, so the multiplier reaches daily crop quality, `cumulativeQuality`, and yield settlement. Seed-1 pure-function check: base quality `0.8028` → `1.0` (clamped) at factor `0.65`.
- **Window-bounded settlement verified in a full season** (seed 1, planted corn): at day 40, inside a day-30 parasitic-wasp window (25 days), `pestQuality` rose from `0.5897` (no release) to `0.7538`; at days 100 and 200, after expiry, both runs were identical at `0.4614` and `0.35`. Suppression is real, bounded, and time-limited — not notice-only.
- **Greenhouse wiring is FIXED relative to the design-doc gap.** `greenhouseDiseaseFactor` is now passed into `fieldPestQuality` at `src/farmbench/engine/agronomy.ts:823`, so under-cover humidity and beneficial counts reach crop settlement. `manage_greenhouse status` also reports `beneficialReleases` and a computed `diseaseFactor` (`src/farmbench/tools/registry/greenhouse.ts:130`), and `advanceGreenhouseNight` runs on owner-only farms through `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:551`, `src/farmbench/engine/labor-system.ts:585`). The stale "does not yet reach crop settlement" note in `lat.md/crops.md#Greenhouse climate and IPM` is no longer true of current code.
- `greenhouseDiseaseFactor` itself (`src/farmbench/engine/greenhouse-climate.ts:106`) lowers the above-threshold humidity disease multiplier by 0.15 per under-cover release, capped at 0.5, and `releaseGreenhouseBeneficials` increments that counter (`src/farmbench/engine/greenhouse-climate.ts:202`).

## What is broken or missing now

- **Suppression ignores the named guild (High).** `beneficialFieldFactor` takes the strongest efficacy across all active field records without consulting `pestId` (`src/farmbench/engine/beneficials.ts:135-152`); `fieldPestQuality` applies that one scalar to a single quality number built from `pestQuality`'s `max` over weeds/insects/disease (`src/farmbench/engine/pests.ts:53`). A `predatory_mite` (0.25 vs gray leaf spot) is therefore treated as weaker than a `parasitic_wasp` (0.4 vs corn rootworm) even for blight damage, and a lady-beetle release suppresses unrelated disease damage. The persona's core premise — matching a release to a named guild — is not represented in settlement. (BIF-01)
- **Under-cover benefits cannot be reached with opening capital** (BIF-06), so the greenhouse disease/beneficial interplay is effectively inert on the canonical 365-day farm despite being wired.
- The under-cover counter is decoupled from the field release record: `manage_greenhouse action='beneficials'` increments `climate.beneficialReleases` (permanent, no decay) while the paid `field.beneficials` record still expires. `greenhouseDiseaseFactor` will keep applying the biological reduction after the paid release has lapsed, for as long as the climate seam exists. (BIF-06, related)

## Exact fixes

1. Thread the pest/guild identity through settlement: change `fieldPestQuality` to accept a per-component factor map, compute `beneficialSuppression(field, pestId, clock)` for each of `weeds`, `insects`, `disease` (or per `PestProfile`), and apply each before `pestQuality`'s `max`. Keep the current single-factor signature as the trailing-neutral default.
2. Derive `greenhouseDiseaseFactor`'s biological term from active `field.beneficials` (or an expiring dated counter) instead of the monotonic `climate.beneficialReleases` integer at `src/farmbench/engine/greenhouse-climate.ts:111`.
3. Update `lat.md/crops.md#Greenhouse climate and IPM` to reflect that the nightly call and settlement wiring now exist; leave the capital-gate caveat documented.
