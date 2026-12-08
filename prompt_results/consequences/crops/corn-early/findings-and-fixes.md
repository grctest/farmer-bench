# Findings and fixes — `corn_early`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime behaviour was not
re-probed.

---

## E-01 — Unharvested-hybrid carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `yield.ts#consecutiveCornSeasons`
  (`:46-58`), `crop-completion.ts:821-833`.
- **Why it matters:** no planting history row is written, so an unharvested hybrid season is
  invisible to the marker haircut and to continuous-corn counting.
- **Exact fix:** seed a yield-less history row at planting and add the hybrid (or a generic
  unharvested marker) to the marker table.
- **Positive regression:** plant, skip harvest, cross day 365, replant → fitness ≤ 0.94 with a named
  marker.
- **Negative regression:** harvested hybrid season → no unharvested haircut.

Re-verified: `field-history.ts:669-685` (no production caller), `:694-698` (marker table),
`:750-782`; `crop-completion.ts:821-833`; `yield.ts:46-58` (source-verified). The hybrid is absent
from the marker table, and the alert mapping in `observe-alerts.ts:1063-1069` would also need the
same generic marker support (see corn report NEW-01).

## E-02 — No replant trigger for the hybrid (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts#REPLANT_TRIGGERS` (`:522-580`), `crop-zones.ts:1603-1612`,
  `hasReplantTriggerForCrop` (`timing-curves.ts:592-594`).
- **Why it matters:** full-season corn gets a thin-stand replant recommendation; the hybrid, which
  shares the same 33,500 seeds/ac and 0.955 stand, gets none. A crusted hybrid stand is silently held.
- **Exact fix:** add `corn_early` with the corn threshold/target and a deadline consistent with its
  earlier harvest window.
- **Positive regression:** crust-killed hybrid stand → `replantRecommended: true`.
- **Negative regression:** healthy hybrid stand → no recommendation.

Re-verified: `timing-curves.ts:522-580` (no `corn_early` row; `corn` sits at `:523-527`),
`timing-curves.ts:592-594`, `crop-zones.ts:1587-1612` (recommendation requires
`hasReplantTriggerForCrop`) (source-verified). Improved fix: give the hybrid its own row
(threshold/target mirroring corn) with
a deadline inside its earlier window - corn's deadline is DOY 145, while the hybrid's optimum ends
DOY 125 - so a crusted hybrid stand still has a replant window.

## E-03 — Hybrid has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Sep 5–Oct 15 window is advisory only, so a mature hybrid can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Oct 15 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Sep 20 → accepted.

Re-verified: `registry-work-order-harvest.ts:326-370` (source-verified).

Improved fix: the dated-window gate (and the catalog-window warning at `:629-635`) must also run in
the zoned booking path. `createZonedHarvestWorkOrder` is entered at `:263-265` whenever the field has
zones - every field in standard mode has opening zones (`lat.md/crops.md:7`) - and returns before
both. Applied only at `:326-370`, the fix is dead in standard runs. See dry-bean NEW-01 for the full
evidence.
- Positive regression (zoned field): hybrid mature after Oct 15 → `OUTSIDE_HARVEST_WINDOW`.
- Negative regression (zoned field): harvest inside Sep 5–Oct 15 → accepted with no warning.

## E-04 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; `PLANTING_SLOPES.corn_early.lossPerDayEarly`
  (`:45-50`) is never applied.
- **Exact fix:** add an early tier to the calibrated window and apply it symmetrically.
- **Positive regression:** plant well before Apr 15 on warm soil → factor < 1.
- **Negative regression:** plant Apr 15–May 5 → factor 1.

Re-verified: `timing-curves.ts:351-359` (no early tier), `:433-450`; `crop-completion.ts:826-831`
(source-verified).

## E-05 — “Same as corn” disease capability is not differentiated (Low)

- **Evidence class:** source-verified.
- **Symbols:** `crop-zones.ts:1478-1480`; `catalog/varieties.ts:172-185`;
  `crop-completion.ts:1061-1071`.
- **Why it matters:** the 55% disease rating lives only on the `corn_early_95rm` variety and scales
  the generic pest weight by 0.3; the hybrid crop id itself has no distinct disease profile, so the
  advertised trade-off is not a crop-level mechanic.
- **Exact fix:** either document that disease differentiation is SKU-only, or add a hybrid pest
  profile.
- **Positive regression:** the 55% SKU shows higher pest sensitivity than a 45% SKU.
- **Negative regression:** identical weather without the SKU → identical disease pressure to corn.

Correction: the pest weight is `1 - 0.3 * diseaseResistance` (`crop-completion.ts:1063`), so 55%
gives 0.835 (a 16.5% reduction), not a "0.3 scale". The SKU is also a `corn` catalog variety made
discoverable under `corn_early` (`catalog/varieties.ts:40-52`) and `resolveVarietyTraits` maps
`corn_early -> corn` (`crop-completion.ts:420-427`), so the trade-off is reachable when that SKU is
bought. Re-verified: `crop-zones.ts:1478-1480`; `varieties.json:4-13` (source-verified).

## [INVALIDATED] E-06 — 0.96 yield factor appears in both the variety and the RMA APH (Low)

- **Evidence class:** source-verified.
- **Symbols:** `varieties.json:5-12` (`yield_potential_pct: 96`), `calibrated-finance.ts:148-160`
  (`aphBuPerAcre: 187.2`).
- **Why it matters:** the same 4% haircut is embedded in actual yield and in insurance liability; if
  unintended it double-penalizes the hybrid.
- **Exact fix:** confirm intent; if not, set APH from the catalog ceiling or remove the variety
  yield factor.
- **Positive regression:** insurance indemnity matches the realized yield shortfall.
- **Negative regression:** a full-season corn APH remains 205.

Invalidated: the duplication is intentional and documented - `calibrated-finance.ts:130-133` says
"`corn_early` is a provisional alias profile: APH is the catalog 195 bu/ac ceiling times the early
SKU's 0.96 yield factor". APH is an expected-yield guarantee, so carrying the same 0.96 as actual
yield is consistent, not a double penalty. `RMA_CROP_PROFILES.corn.aphBuPerAcre` is 205
(`calibrated-finance.ts:135-147`) (source-verified).

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| E-01 | Confirmed | `field-history.ts:669-685`, `:694-698`, `:750-782`; `crop-completion.ts:821-833` |
| E-02 | Confirmed; fix made concrete | `timing-curves.ts:522-580`, `:592-594`; `crop-zones.ts:1587-1612` |
| E-03 | Confirmed; fix improved (zoned path) | `registry-work-order-harvest.ts:263-265`, `:326-370`, `:629-635` |
| E-04 | Confirmed | `timing-curves.ts:351-359`, `:433-450`; `crop-completion.ts:826-831` |
| E-05 | Corrected (pest-weight math, SKU reachability) | `crop-completion.ts:420-427`, `:1063`; `catalog/varieties.ts:40-52` |
| E-06 | Invalidated (documented intent) | `calibrated-finance.ts:130-133`, `:135-160` |

Counts: 4 confirmed / 1 corrected / 1 invalidated / 0 new. No runtime probe was run; all
dispositions are source-verified.
