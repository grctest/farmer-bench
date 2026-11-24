# Findings and fixes — intercrop-grazing farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| IG-1 | High | FIXED | Grazed forage credits `feedReserveValueCents`. |
| IG-2 | High | FIXED | Grazing uses paddock/parasite model. |
| IG-4 | High | FIXED (partial) | Status read exists; field/observation detail thin. |
| IG-10 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no companion band. |
| IG-5 | Medium | FIXED | Stale signals gated. |
| IG-8 | Medium | FIXED (partial) | Manure kg credited; economics unposted. |
| IG-9 | Medium | FIXED (partial) | Per-species credit live; zoned parity open. |
| IG-6 | Medium | FIXED (partial) | Lever added; cheat sheet gap. |
| IG-3 | Medium | still-open | Residual unit mismatch. |
| IG-7 | Medium | still-open | Rye penalty unreachable. |
| IG-11 | Low | FIXED | Seam fixes intact. |
| IG-12 | Low | FIXED (partial) | Species gating added. |

---

## IG-1 (High) — FIXED: feed value is credited

`grazeCoverCrop` now adds `feedReserveValueCents` using `NOMINAL_FEED_VALUE_CENTS_PER_KG` (`src/farmbench/engine/intercropping.ts:322-334`; constant at `src/farmbench/engine/livestock-reserves.ts:58`), so `feedQualityFromValue` no longer derates the grazed reserve to 0.5. FIXED.

## IG-2 (High) — FIXED: rotational-grazing model used

`intercropping.ts` now imports and calls `checkRotation` (`:267`), `grazePaddock` (`:289`) and `restPaddockGrowth` (`:215`) and records `residualCm`, `parasiteLoad`, `forageCeilingKgHa` and `overgrazed` on each bout (`:300-310`). Companion fields carry `coverGrazingPaddock` (`:319`). FIXED.

## IG-8 (Medium) — FIXED (partial): manure trail restored

`grazeCoverCrop` now increments `herd.manureKg` from `manureKgHa * areaHa` (`intercropping.ts:332-333`) while keeping the soil N credit (`:315-317`). Residual: `manureHandlingEconomics` (`src/farmbench/engine/grazing.ts:679`) is still unposted. **Fix (residual):** post the handling cost when a graze bout is recorded.

## IG-4 (High) — FIXED (partial): companion state readable

`get_intercrop_status` remains the reliable read (`src/farmbench/tools/registry/intercropping.ts:89-115`); observation now includes `intercropCompanion` (`src/farmbench/engine/observe-views.ts:1170-1172`). Residual: no forage quantity, rest countdown or termination-age fields in field status/observation. **Fix (residual):** share a companion projection across all three reads with `grazeEligible`/`terminationEligible` flags.

## IG-5 (Medium) — FIXED: stale signals gated

`coverTerminationReady` (`src/farmbench/engine/intercropping.ts:408`) now gates the `cover_ready` alert (`src/farmbench/engine/observe-alerts.ts:958-967`) and both lever sites (`src/farmbench/engine/profit-opportunities.ts:400,405,562`). FIXED.

## IG-6 (Medium) — FIXED (partial): graze lever discoverable

`visibleProfitOpportunities` now handles `graze_cover_crop` gated on a ready cover and a ruminant herd (`src/farmbench/engine/profit-opportunities.ts:402-408`). Residual: `EXPANSION_TOOL_NAMES` in `src/farmbench/providers/prompt.ts:168-182` still lists `terminate_intercrop` but not `graze_cover_crop`. **Fix (residual):** add the tool to the provider cheat sheet.

## IG-12 (Low) — FIXED (partial): species gating

`RUMINANT_SPECIES` (`src/farmbench/engine/intercropping.ts:87`) gates `grazeCoverCrop` (`:263`) and `auPerHeadForSpecies` scales consumption (`:288`), replacing the flat 25 kg/head/day for all species. Residual: small range-herd attrition risk is still an advisory-only edge. **Fix (residual):** warn when a range herd's head count cannot sustain a graze bout.

## IG-9 (Medium) — FIXED (partial): per-species credit

`terminateIntercrop` banks `profile.nitrogenCreditKgHa` through `applyNutrients` (`src/farmbench/engine/intercropping.ts:257-270` region) and the whole-field/zones credit path uses `applyLimeToZones`/`applyNutrients` (`src/farmbench/engine/crop-zone-commit.ts:447`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:1116`). Residual: the two paths still do not provably use one shared per-profile credit with acreage weighting. **Fix (residual):** unify both paths on `INTERCROP_PROFILES[id].nitrogenCreditKgHa` and distribute to `zoneSoils` by acreage.

## IG-10 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. No verified grazed-cover practice payment or fresh companion-year A/B exists. **Fix:** add a verified practice payment or a seed-1 companion regression; do not invent constants.

## IG-3 (Medium) — still-open: residual unit mismatch

`MIN_COVER_FORAGE_KG_HA = RESIDUAL_MIN_CM * 100` (`src/farmbench/engine/intercropping.ts:84`) still treats a 8 cm sward height (`src/farmbench/engine/grazing.ts:81`) as 800 kg/ha. **Fix:** define a dedicated kg/ha floor or convert through a published bulk density.

## IG-11 (Low) — FIXED: v2 seam fixes intact

Fallback args, herd gating (`src/farmbench/tools/registry/intercropping.ts:50-51`), maturity gate, competition factor and bounded invariant-checked grazing records remain in current source. No fix; keep regressions green.

## v3 findings closed by applied fixes

IG-1, IG-2, IG-5, IG-8 (partial), IG-9 (partial), IG-10 (publication half only — PARTIAL, not FIXED), IG-11, IG-12 (partial), and IG-6 (partial). Retained still-open: IG-3, IG-7 (`cerealRyeImmobilizationPenaltyLbAc` still lacks a live companion-context caller at `src/farmbench/tools/registry-work-orders.ts:612-614`) and the named residuals.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set (value-added/manure, spatial, work orders, labor, information, core). **No additional finding was demonstrably closed:** `MIN_COVER_FORAGE_KG_HA = RESIDUAL_MIN_CM * 100` remains (`src/farmbench/engine/intercropping.ts:84`); `cerealRyeImmobilizationPenaltyLbAc` is still called only when explicit cover context is supplied and the sole production caller passes `{previousCropId:'corn'}` (`src/farmbench/tools/registry-work-orders.ts:612-614`); `manureHandlingEconomics` is still definition-only (`src/farmbench/engine/grazing.ts:679`); `graze_cover_crop` is still absent from `EXPANSION_TOOL_NAMES` (`src/farmbench/providers/prompt.ts:168-182`). Partial improvement recorded: `get_intercrop_status` now returns `forageKgHa` (`src/farmbench/tools/registry/intercropping.ts:144`), but field status/observation still lack forage/rest/termination detail (IG-4 residual). New caveat: IG-10 is PARTIAL — publication is truthful but seed 1 is unprofitable.
