# Findings and fixes — beef cow-calf (source-verified re-audit, 2026-11-28)

All claims **source-verified** against current `src/`; no dispatcher probe, no `runtime-probed` claims. Severity per prompt §6, each with an exact file/symbol fix and positive/negative regression scenarios.

## C-F1 — MEDIUM — No THI→conception / early-embryonic-loss authority

**Finding.** Heat intake is live (`heatIntakeFactor` consumed at `livestock-tick.ts:236-239`), and breeding gates exist (`BREEDING_WINDOWS.cow:36-45` = 450 d / BCS 2.5 / 283 d; `gestationLossProbability:317-328`). But `gestationLossProbability` is driven only by condition, health and disease — **no temperature/THI input** and no named `thiConceptionPenalty`. `observe-views.ts` exposes heat bands as weather/crop reads, not as a breeding input.

**Fix.** Add a state-derived `thiConceptionPenalty(tMaxC, rh)` in `src/farmbench/engine/livestock-breeding.ts`, multiply `gestationLossProbability` (`:317`) and the conception path in `advanceHerdGestation:233` by it, and publish the band in `get_herd_status`.
**Positive regression.** Moderate THI leaves conception unchanged. **Negative regression.** A heatwave lowers intake *and* conception/loss odds, both observable.

## C-F2 — MEDIUM — No seeded proof of in-run calving

**Finding.** `BREEDING_WINDOWS.cow:283` and `advanceHerdGestation:233-280` are live via the Night tick (`livestock-tick.ts:706`); 283/343 days arithmetically fit 365 days. No fixed-seed dispatcher probe was run showing a cow bred early enough calving before day 365 — a verification limit, not a proven engine defect.

**Fix.** Add a `--seed 1` regression that breeds at day 1 with a recorded sire and asserts a calving event before day 365 plus a differing terminal hash.
**Positive regression.** Calving occurs before day 365. **Negative regression.** Breeding below 450 d or BCS 2.5 is rejected with a specific code.

## C-F3 — LOW — Dystocia assistance consequences not runtime-probed

**Finding.** `livestock-husbandry.ts#dystociaAtCalving` and `manage_livestock action:parturition(assist)` are source-live, but no paired seeded run demonstrates assisted-vs-unassisted survival or a non-destructive failure code.

**Fix.** Add a paired fixed-seed probe asserting assisted survival and unassisted loss/death movement with a specific code.
**Positive regression.** Assisted event leaves cow and calf. **Negative regression.** Unassisted dystocia records loss without state corruption.

## C-F4 — LOW — Pre-sale calf grade not exposed (cull quote is now available)

**Finding.** `processorDeliveryAcceptance` (`livestock-processing.ts:738`) derives calf/cull grades from persisted weight, condition and marbling EPD (`:792-800`), and `get_cull_quote` (`tools/registry/quotes.ts:409-440`, backed by `cullQuoteForHerd:2079-2111`) **now publishes state-derived cull class and price** — that part of the old "no grade exposure" claim is resolved. No tool publishes a *pre-sale calf grade* before shipment.

**Fix.** Add a `calfGrade`/`calfQuote` field to `get_herd_status` derived from the same `processorDeliveryAcceptance` inputs, naming the enabling sale tool.
**Positive regression.** Quote matches persisted weight/EPD. **Negative regression.** Withdrawal/disease blocks the sale and the quote.

## C-F5 — LOW — Pasture vs barn manure flows not pinned by a tick assertion

**Finding.** `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay = 25` (`calibrated-livestock.ts:58-63`) matches the catalog, but no seeded assertion proves distinct pasture-deposition and confined-barn-handled quantities persisting across a phase boundary.

**Fix.** Add a tick-level assertion for `head × 25` kg/day and separate barn/pasture ledger rows.
**Positive regression.** Quantity persists across the boundary. **Negative regression.** Setback/capacity violation rejected at application.

## Now-fixed / resolved (not current defects)

- **Stale "dehorn/castrate/tag not distinct routine ids" — RESOLVED:** `ROUTINE_PROCEDURES.dehorn/castrate/tag_id:36-70` with `allowedSpecies` including `beef_cow_calf`.
- **Stale "no cull quote exposed" — RESOLVED for culls:** `get_cull_quote` (`tools/registry/quotes.ts:409-440`) publishes state-derived class/price; only the calf-grade half remains (C-F4).
- Live and **not** findings: `giveColostrum` (`livestock-nutrition.ts:406`) with `COLOSTRUM_WINDOW_DAYS = 2` (`:28`), `BREEDING_WINDOWS` 450 d/BCS 2.5/283 d, `selectionIndex`/`inbreedingCoefficient`, sire `beef-001` EPDs, growth 35/250/550/650 kg over 540 d, hay+mineral ration (`livestock-ration.ts:68-72`), ration switch penalty, heat intake.
