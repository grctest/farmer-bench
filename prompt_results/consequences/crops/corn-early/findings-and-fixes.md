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

## E-03 — Hybrid has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Sep 5–Oct 15 window is advisory only, so a mature hybrid can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Oct 15 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Sep 20 → accepted.

## E-04 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; `PLANTING_SLOPES.corn_early.lossPerDayEarly`
  (`:45-50`) is never applied.
- **Exact fix:** add an early tier to the calibrated window and apply it symmetrically.
- **Positive regression:** plant well before Apr 15 on warm soil → factor < 1.
- **Negative regression:** plant Apr 15–May 5 → factor 1.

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

## E-06 — 0.96 yield factor appears in both the variety and the RMA APH (Low)

- **Evidence class:** source-verified.
- **Symbols:** `varieties.json:5-12` (`yield_potential_pct: 96`), `calibrated-finance.ts:148-160`
  (`aphBuPerAcre: 187.2`).
- **Why it matters:** the same 4% haircut is embedded in actual yield and in insurance liability; if
  unintended it double-penalizes the hybrid.
- **Exact fix:** confirm intent; if not, set APH from the catalog ceiling or remove the variety
  yield factor.
- **Positive regression:** insurance indemnity matches the realized yield shortfall.
- **Negative regression:** a full-season corn APH remains 205.
