# Findings and fixes — dairy cow (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## DC-04 — LOW — `sire-dairy-001` EPD naming drift

**Finding.** `genetics.json` uses `milk_lb`/`fat_lb`/`protein_lb` (1200/45/38) reaching `livestock-genetics.ts#selectionIndex`; the brief's bare `milk/fat/protein` wording is drift.

**Fix.** Document the `_lb` units; add a unit-normalization note.

**Positive regression.** An EPD reaches `selectionIndex` and changes merit. **Negative regression.** A missing sire leaves the baseline unchanged.

## DC-05 — MEDIUM — No pre-purchase bulk-tank/stall brief

**Finding.** Tank temperature and stall cleanliness are observable after purchase; the buy-side brief for `dairy_cow` covers generic housing/facility capacity only.

**Fix.** Extend the `buy_livestock` brief for `dairy_cow` with tank-temp and stall-density risks and enabling tools.

**Positive regression.** Warm-tank risk is disclosed before purchase. **Negative regression.** An empty farm still buys safely.

## DC-06 — LOW — 42¢/lb and 25 units/day are catalog figures, not settlement literals

**Finding.** Settlement uses Class III + component/SCC math (`dairy-operations.ts#milkSettlementMultiplier`, `CALIBRATED_DAIRY`); `animals.json` carries `daily_product_units_per_head: 25`.

**Fix.** Cite live symbols in docs rather than stale literals.

**Positive regression.** Settlement tracks the catalog/state price. **Negative regression.** A caller-supplied price label is ignored.

## DC-07 — LOW — `headWeightedTankTempC` has no live caller

**Finding.** `dairy-operations.ts#headWeightedTankTempC:262` is newly exported but its only occurrence is the definition; no observation or settlement path consumes it, so it is advisory.

**Fix.** Add a live caller in the bulk-tank observation/settlement path, or keep it explicitly advisory in docs.

**Positive regression.** A warm-tank readout changes a status field. **Negative regression.** No settlement depends on the helper until wired.

## Resolved since the prior audit

- **DC-01 (two dry-off authorities 245 vs 305) — RESOLVED:** `livestock-breeding.ts:265-267` now calls `shouldDryOff(herd.lactationDay ?? 0, CALIBRATED_DAIRY.dryPeriodDays)` and sets `lactationDay` to `DAIRY_DRY_OFF_LACTATION_DAY` (245); the two authorities agree.
- **DC-02 (two SCC discount tables) — RESOLVED:** `dairy-operations.ts#milkSccDiscountFactor:593-595` now delegates to `milkSettlementMultiplier`, which uses `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`.
- **DC-03 (no dairy-specific cull class) — RESOLVED:** `livestock-cohorts.ts:1489+` adds a `dairy_cow` branch deriving cull from SCC, mastitis, lactation yield, days open and the 2190-day lifespan.
- **Heat-stress conception authority — RESOLVED:** `livestock-breeding.ts#thiConceptionPenalty` is live inside `gestationLossProbability` on the Night conception path.
- **Welfare / procedure pricing / welfare reputation — RESOLVED:** `WELFARE_MINIMUM_STANDARD` in `livestock-health.ts`, `procedureAdjustedSaleCents` in the registry, and `reputation.ts#recordWelfareReputation` from the processing sale path are all live.

## Verified as current (not findings)

HPAI dairy-only added pathogen with the 14-day milk hold, TMR persisted-mix authority, lactation yield and withdrawal sale gate are live at source.
