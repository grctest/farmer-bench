# Findings and fixes

Severity: **High** = blocks a lot or mints value relative to the intended rule;
**Medium** = reachable but wrong, unobservable, or bypassable; **Low** = schema or
evidence debt.

Every finding cites a `file#symbol` pair with its live-caller chain, and where a
number is claimed the fixed-input probe output is quoted. No runtime season probe
was run (operator restriction; see the end of this file).

## Summary

| ID | Severity | Finding | Anchor |
|---|---|---|---|
| M-01 | High | PHI breach can *upgrade* a lot's grade | `crop-completion-harvest.ts#applyHarvestCompletion` |
| M-02 | High | Mycotoxin index has four divergent derivations; observation can hide a downgrade | `observe-views.ts#buildSalesObservationSlices` vs `drying.ts#effectiveGradeForLot` |
| M-03 | High | Failed residue screen is permanent and dead-ends the lot | `food-safety.ts#withPersistedResidueResults` |
| M-04 | Medium | Book-value cap absorbs the grade discount | `market-sale-paths.ts#settledLotPriceCents` |
| M-05 | Medium | `effectiveGradeForLot` early-returns a lighter crop grade and skips mycotoxin | `drying.ts#effectiveGradeForLot` |
| M-06 | Medium | No pre-harvest PHI visibility; zoned harvest blocks while whole-field prices | `observe-alerts.ts#fieldDecisionProjection`, `crop-zones.ts#harvestZone` |
| M-07 | Medium | `withPersistedRefusalReason` has no caller, so refused-lot persistence is inert | `market-sale-paths.ts#withPersistedRefusalReason` |
| M-08 | Medium | Food-safety readouts disagree with the sale gate | `w3-read-tools.ts#get_food_safety_status`, `quotes.ts#getResidueStatus` |
| M-09 | Low | `sell_spot` schema advertises `priceCentsPerBu` but neither reads nor echoes it | `input-schema-fallbacks.ts` / `markets-tool-sell-spot.ts` |
| M-10 | Low | Only a seed-3 grade-stamp proxy lens, no committed seed-1 end-to-end probe | `lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` |
| M-11 | Low | `settle_elevator` bypasses the shared lot-consumption gate (traceability/refusal) | `tools/registry/logistics.ts` (`settle_elevator`) |

---

## M-01 (High) — A PHI breach can improve the lot's grade

**Where:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
(`grade: phiViolated ? 'sample' : worstGrade([...])`, ~line 1446).

**Live-caller chain:** `engine/scheduler/index.ts#runScheduler` →
`engine/crop-completion.ts#applyCropWorkOrderCompletion` →
`crop-completion-harvest.ts#applyHarvestCompletion`; the lot then prices through
`drying.ts#effectiveGradeForLot` → `markets.ts#spotQuoteForLot` → `#sellSpotLot`.

**Evidence:** `sample` is a 0.15 haircut, lighter than `sprout_damaged` 0.25,
`heat_damaged` 0.30, `smoke_damaged` 0.35, `C` 0.28 and `processing` 0.60
(`grade-discounts.ts#GRADE_DISCOUNTS`). Probe:

```text
{"natural":"sprout_damaged","naturalDiscount":0.25,"sampleDiscount":0.15,
 "phiForcedGrade":"sample","verdict":"PHI-violation IMPROVES the lot vs natural grade"}
```

**Impact:** harvesting inside the spray interval can pay *more* than a legal
harvest of the same sprouted/heat-damaged lot. The violation is still recorded
(a `spray_label` violation, 5,000-cent fine risk), but the grade penalty is
inverted.

**Fix:** make the PHI grade a candidate in the worst-grade fold:

```ts
grade: worstGrade([
  phiViolated ? 'sample' : null,
  crackedDowngrade,
  maltingGrade,
  combinedGrade,
  sproutGrade,
  quality.grade,
  harvestMoisturePct === null ? null : harvestGradeForCrop({ /* unchanged */ }),
]),
```

---

## M-02 (High) — The mycotoxin index has no single authority

**Where:**
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (~1297-1307)
computes the published per-lot index with **fixed 25 °C**, **no catalog
profile**, **no aeration equilibrium** and **no co-stored mates**;
`src/farmbench/engine/observe-views-slices.ts#buildStorageObservationSlice`
(~184-190) and `tools/registry/observability.ts#get_storage_status` use
`grainTemperatureC ?? 25` with profile but no mates;
`src/farmbench/engine/drying.ts#effectiveGradeForLot` (the settlement gate) uses
`food-safety.ts#lotBinTemperatureC` (`bin ?? grain ?? 20`), the full
`#mycotoxinRiskContextForLot`, and `#coStoredMycotoxinRisk` mates.

**Live-caller chain (settlement):** `drying.ts#effectiveGradeForLot` →
`markets.ts#spotQuoteForLot` → `#sellSpotLot`, `market-system.ts#settleLimitOrdersNight`,
`tools/registry/logistics.ts` (`settle_elevator`),
`tools/registry/market-channels.ts` (direct). Co-storage stamps are written by
`drying.ts#applyCoStoredRiskIndexesNight` from
`market-system.ts#createMarketSystem`.

**Evidence (fixed-input probes):**

```text
# 18% moisture, 48 wet hours
{"observationTemp25":57.6,"settlementFallbackTemp20":38.4,
 "observationSaysSample":true,"settlementSaysSample":false}

# own risk 40, wet mate 60
{"ownRisk":40,"riskWithCoStoredMate60":55,"mateUpliftPushesToSample":true}

# oats profile, 18% / 36 h
{"saleableLotObservation":43.2,"saleSettlement":51.923,
 "observationSaysSample":false,"settlementSaysSample":true}
```

**Root cause note:** `food-safety.ts#lotBinTemperatureC` reads `binTemperatureC`,
but no `InventoryLotState` ever carries that field (the only producer is a
readout object in `quotes.ts` ~643), so the "bin temperature" authority is really
`grainTemperatureC ?? 20`.

**Impact:** an AI agent cannot see the downgrade it will pay (oats profile,
co-storage mate) and can be scared off by one it will not pay (25 vs 20 °C). The
same row also publishes two prices: `netQuoteCentsPerUnit` from the stored grade
vs `spotQuoteCentsPerUnit` from the effective grade.

**Fix:**
- `observe-views.ts#buildSalesObservationSlices`: compute
  `const own = ownMycotoxinRiskIndexForCoStorage(lot); const risk = own === null ? null : coStoredMycotoxinRisk(own, lot.coStoredMateRiskIndexes ?? []);`
  and publish `effectiveGrade: effectiveGradeForLot(lot)`.
- `grainStorageRiskReadout` callers in `observe-views-slices.ts` and
  `observability.ts`: pass `lotBinTemperatureC(lot)`, not `grainTemperatureC ?? 25`.
- Add a shared `mycotoxinRiskForLot(lot)` helper and have every surface call it.

---

## M-03 (High) — A failed residue screen is permanent

**Where:** `src/farmbench/engine/food-safety.ts#withPersistedResidueResults`
(writes `lot.residueTestResult`); `residueTestOutcome` replays a persisted result
before any other check; `tools/registry/food-safety-residue-lab.ts#cancelResidueTest`
returns `ALREADY_TESTED`; `tools/livestock/registry-livestock-sales.ts`
`RESIDUE_REJECTED` (no `enablingTool`).

**Live-caller chain:** `run_residue_test` (registry entry) → `withPersistedResidueResults`;
`markets.ts` `sell_product` (~1074) persists the sale draw before
`sellLivestockProduct`, whose failure path rejects at ~821-909.

**Evidence:** grep shows `residueTestResult` has one writer
(`withPersistedResidueResults`) and no clearing writer anywhere in `src/`. The
`cancel_residue_test` description itself says a completed result is never
erased. The rejection payload names no remedy, and `get_food_safety_status` does
not publish the result.

**Impact:** using the advertised lab service (1,500-cent fee) on a lot that
fails permanently bricks it: every shared-gate outlet (donation, neighbour sale,
`sell_product`, the livestock sale gate) replays the failure. There is no
retest, no clear action and no disposal hint.

**Fix:**
- Add a gated retest: allow exactly one re-sample once the blocking cause is
  gone (`lotWithdrawalClock(...) === null` and `traceabilityComplete(lot)`),
  keyed `productId:lotId:retest` so it cannot re-roll.
- Or add `dispose_residue_failed_lot` (once-keyed, costed) and name it in
  `RESIDUE_REJECTED` as `enablingTool`.
- Publish `residueTestResult` in `get_food_safety_status`.

---

## M-04 (Medium) — The book-value cap absorbs the grade discount

**Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
(payable = `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`,
~line 698).

**Live-caller chain:** `markets.ts#spotQuoteForLot` → `#sellSpotLot`;
`market-system.ts#settleLimitOrdersNight`; `logistics.ts` (`settle_elevator`).

**Evidence (fixed-input probe, 1,000 bu, book 500 c/bu):**

```text
{"market600":{"no1":500,"sample":500,"downgradeCutsPayment":false},
 "market450":{"no1":450,"sample":383,"downgradeCutsPayment":true}}
```

**Impact:** whenever the market quote exceeds the lot's booked value per unit
(outside the harvest-discount window, or on an already written-down lot), a
sample-grade lot pays exactly the same as a sound one. The downgrade is then
cosmetic until the market falls.

**Fix:** when the resolved grade is a state-derived penalty grade, settle on
`gradeAdjustedMarketPriceCents` (the policy `sellSpotLot` already applies for
`sample`), or write the inventory value down at downgrade so the book basis
cannot exceed the discounted quote. At minimum publish
`gradePenaltyAbsorbed: true` on the quote.

---

## M-05 (Medium) — `effectiveGradeForLot` early-returns a lighter crop grade

**Where:** `src/farmbench/engine/drying.ts#effectiveGradeForLot`
(`if (cropRefusal !== null) return cropRefusal.grade;`, ~line 1426).

**Live-caller chain:** same as M-02.

**Evidence (fixed-input probe, barley, 16% moisture, 150 wet hours):**

```text
malting -> feed          (GRADE_DISCOUNTS.feed = 0.12)
US No. 1 -> sample       (GRADE_DISCOUNTS.sample = 0.15)
```

**Impact:** a malting lot that is also mycotoxin-suspect settles at `feed`
(12% haircut) instead of `sample` (15%), and the storage-risk check is skipped
entirely. It also makes outlets disagree: the `sell_spot` preview
(`crop-quality.ts#settlementGradeCapForLot`) can cap to `sample` while
`spotQuoteForLot` settles `feed`.

**Fix:** fold the candidates instead of returning early:

```ts
const risk = ownMycotoxinRiskIndexForCoStorage(lot);
const riskGrade = risk !== null && coStoredMycotoxinRisk(risk, lot.coStoredMateRiskIndexes ?? []) >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ? 'sample' : null;
return worstGrade([cropRefusal?.grade, riskGrade, grade]) ?? grade;
```

---

## M-06 (Medium) — PHI is not visible or enforced before harvest

**Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
(no PHI gate); `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`
(no `phiUntilDay`); `src/farmbench/engine/crop-zones.ts#harvestZone`
(`ZONE_PHI_BLOCKED`); `src/farmbench/engine/zone-fanout.ts` (publishes the block).

**Live-caller chain:** harvest booking → scheduler completion →
`applyHarvestCompletion` (which only prices PHI, does not block); the zoned path
blocks inside `harvestZone`.

**Impact:** whole-field harvest inside a spray interval is never blocked or
warned, only penalised (and M-01 can invert even that), while a zoned harvest is
refused. An agent cannot read a PHI countdown from the observation at all; it
must join `get_crop_protection_label`'s `phiDays` to the last spray day itself.

**Fix:** add `phiUntilDay`/`phiBlocked` to `fieldDecisionProjection` and
`get_spray_stop_status`, and return a `PHI_ACTIVE` warning (or an explicit
override block) from `createHarvestWorkOrder`, matching the zoned gate.

---

## M-07 (Medium) — `withPersistedRefusalReason` has no caller

**Where:** `src/farmbench/engine/market-sale-paths.ts#withPersistedRefusalReason`
(exported, grep-verified zero call sites).

**Live-caller chain (read side):** `drying.ts#effectiveGradeForLot` (~1410),
`food-safety.ts#lotConsumptionBlock` (~619), `market-sale-paths.ts#settledLotPriceCents`
(~561). No writer ever stamps `refusalReason` on a lot.

**Impact:** the documented "persisted refusal, no caller label clears it" gate is
inert. Refused lots are not marked, so the same refusal has to be re-derived on
every attempt and nothing prevents an outlet that forgets a check from selling a
previously refused lot.

**Fix:** either call it where a `SaleRefusal` is produced (e.g. in
`sellSpotLot` before throwing, and in `settle_elevator`), or delete the helper
and the read branches so the docs stop promising a persistence that does not
exist.

---

## M-08 (Medium) — Food-safety readouts disagree with the sale gate

**Where:** `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status`
(no persisted `residueTestResult`); `src/farmbench/tools/registry/quotes.ts`
`getResidueStatus` (~847-858, aggregate withdrawal, no per-lot probe).

**Live-caller chain (gate):** `food-safety.ts#residueTestAcrossLots` with
`withdrawalActiveForLot: lotWithdrawalProbe` in
`tools/livestock/registry-livestock-sales.ts` and `tools/registry/markets.ts`.

**Impact:** the status tool can show a saleable lot that the sale will reject
(residue hold hidden), and the residue readout can report a withdrawal the gate
would not apply (no lot scoping).

**Fix:** include `residueTestResult` in `get_food_safety_status`, and pass
`withdrawalActiveForLot` in `getResidueStatus` exactly as the sale gate does.

---

## M-09 (Low) — `priceCentsPerBu` is advertised but silently ignored by `sell_spot`

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
(the generated key table includes `priceCentsPerBu` for `sell_spot`, and it is
not in `REJECTED_PRICE_ARG_KEYS`); `tools/registry/markets-tool-sell-spot.ts`
neither reads nor echoes it (`settle_elevator` echoes it in `ignoredArgs`).

**Impact:** an agent can send a price-like argument that the engine ignores and
the result does not mention. The engine still cannot settle a caller price
(`sellSpotLot` requires `priceIsStateDerived`), so nothing is minted, but the
ignored-argument policy ("honoured, echoed, or rejected") is breached in the
default schema mode.

**Fix:** add `priceCentsPerBu`/`price_per_bu` to `IGNORED_SALE_PRICE_ARGS` (so
`sell_spot` rejects it with `CALLER_PRICING_IGNORED`) or echo it in `ignoredArgs`.

---

## M-10 (Low) — Only a grade-stamp proxy lens; no committed seed-1 end-to-end probe

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
entry `15-mycotoxin-phi-downgrade-farmer` ({grade: 'US No. 1'} vs {grade: 'sample'});
committed result in `docs/reference/scripted-year-baseline.json`
(`deltaCents: 28940`, seed 3, `pass: true`).

**Impact:** the committed counterfactual proves grade→cash transmission but not
PHI-breach or wet-holding behaviour, and it is seed 3, not the prompt's seed 1.

**Fix:** add a deterministic dispatcher fixture (seed 1) with three arms
(`phi_clear`, `phi_breach`, `wet_held_then_dried`) asserting lot grade, settled
cash, violation count and terminal NAV.

---

## M-11 (Low) — `settle_elevator` bypasses the shared lot-consumption gate

**Where:** `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`): it checks
graded-lot shelf life/withdrawal (`value-added-processing.ts#gradedLotSettlementBlock`),
liens (`lender.ts#lienSaleGuard`), elevator location and buyer standing, but never
calls `food-safety.ts#lotConsumptionBlock` (grep-verified: no residue/traceability/refusal
check in the file).

**Live-caller chain:** `haul_load` (no residue/traceability gate in
`engine/crop-haul.ts` either) → `settle_elevator`. Compare
`tools/registry/markets-tool-sell-spot.ts` (`sell_spot`), which does call
`lotConsumptionBlock`.

**Impact:** for bushel grain the elevator is the one human-consumption-adjacent outlet
that does not enforce lineage or a persisted refusal. In practice harvest lots are
traceable, so the bite is small; but if a lot is ever minted untraceable or refused,
the elevator path will still pay it.

**Fix:** decide the policy explicitly. If the elevator may bypass lineage, document it
in `lat.md/compliance-trade.md`; otherwise call
`lotConsumptionBlock(lot, clock, { requireTraceability: true })` before pricing and
return its code with its enabling tool.

---

## Non-findings (checked, no defect)

- **`mycotoxinRiskIndex` is not a dead seam.** It reaches settlement through
  `ownMycotoxinRiskIndexForCoStorage` → `effectiveGradeForLot` →
  `spotQuoteForLot`/`sellSpotLot`, and through `settle_elevator`, direct
  channels and Night limit fills. The prompt's suspected "displayed but never
  settled" seam is disproved.
- **`GRADE_DISCOUNTS` is one object and one authority** (`grade-discounts.ts`,
  forwarded by `market-sale-paths.ts`); `GRADE_MULTIPLIERS` is derived from it.
- **Caller-supplied prices are rejected**: `sell_spot` returns `INVALID_SALE` /
  `CALLER_PRICING_IGNORED`, `sellSpotLot` refuses non-state-derived prices, and
  `settle_elevator` echoes and ignores its price/basis/premium arguments.
- **`traceabilityComplete` is a hard gate on the shared consumption outlets**,
  not a notice (though `settle_elevator` does not consult it).
- **A failed residue screen rejects the livestock product sale, fines 30,000
  cents and docks buyer standing 10**; its permanence is M-03.
- **`elevatorSettlementCents` is a documented advisory calculator with no
  internal caller** (`validity/authority-map.ts#AUTHORITY_ENTRIES`), and the live
  elevator path is `buildSettlementTicket`; this matches the docs and is not a
  hidden defect.

## Evidence method and limits

- Every claim above was read from this checkout; the probe commands were
  single-shot `bun -e` calls of pure engine functions with fixed inputs.
- The operator forbids the test suite, and a 365-day dispatcher probe is
  compute-heavy, so no season-level runtime probe was run. M-10 records that
  gap rather than asserting a runtime result.
- Seeds: the committed lens is seed 3 (the artifact's recorded seed); the
  prompt's seed 1 has no committed artifact in this checkout.
