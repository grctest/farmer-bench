# Stage 3 — Application mechanics

**Verdict: Partially functional** (the record is persisted and the 1.07 / +0.12
factors are consumed at harvest quality; persisted soil water and leaching are
not changed; the out-of-window refusal is a harness error).

## Scope

Verify `applySoilAmendment` gives uptake 1.07 and water +0.12. The application
must change real soil, seed or crop state with the published rate and units, not
just a notice.

## Evidence matrix

| Gate | Symbol | Observation | Evidence class |
|---|---|---|---|
| Profile values | `soil-amendments.ts#AMENDMENT_PROFILES.biochar` (L38-L46) | `uptakeFactor: 1.07`, `waterHoldingUplift: 0.12`, `nitrogenCreditKgHa: 0`, `persistenceDays: 730`, `costCentsPerAcre: 9800` | source-verified |
| Application handler | `applySoilAmendment` (L222) | field lookup → window check → profile + catalog price → cap → idempotency → active-count → cost → inventory consume → cash check → ledger → append `AmendmentRecord` | source-verified |
| Stored record | `state/field-state.ts#AmendmentRecord` | `id`, `amendmentId`, `appliedYearIndex`, `appliedDay`, `untilDay`, `durationDays`, `untilYearIndex`, optional `overApplicationPenaltyCents` | source-verified |
| Rate / units | `applySoilAmendment` L282, L278-L286 | charge per `field.acres`; inventory consumption `requiredUnits = field.acres` with `lot.unit === 'acre'`; `cashCost = round(field.acres × 9800)` | source-verified |
| Uptake effect | `amendmentUptakeFactor` (L479) → `agronomy.ts` L1879 (quality `physicalQualityRaw`) | multiplies the daily physical quality; cumulative quality feeds `biologicalYield` and `valueFactor` at harvest | source-verified |
| Water effect | `amendmentWaterFactor` (L495) → `agronomy.ts` L2048 (`waterQuality`, capped 1) | multiplier on the daily water quality component only | source-verified |
| Persisted soil water | `soil.ts#updateSoilWithFlux`, `fieldCapacityMm`, `soil.waterMm` | **no reader of `field.amendments`**; biochar does not change water retention, drainage, leaching, pH or OM | source-verified (B-3) |
| Soil-effect authorities | `soil.ts#coverFractionForField` (L1383), `#nitrateLeachingKgHa` (L494) | read crop cover/residue and nitrate/drainage only; **no amendment input** | source-verified (B-3) |
| Ledger settlement | `applySoilAmendment` L311-L364 | debit `fertilizer` expense; credit `cash` (cash path) or credit `inventory` + optional penalty `cash`; balanced entry | source-verified |
| Same-day idempotency | `applySoilAmendment` L253-L263 | repeat (same amendment, year, day) returns `{ok:true, state, data:{costCents:0}}` | source-verified |
| Window guard | `amendmentApplicationInWindow` (L108) / `AMENDMENT_OUT_OF_WINDOW_STAGES` (L102) | allowed only when `cropStand.stage` is not `flowering`/`grain_fill`/`mature`; else returns `{ok:false, code:'OUT_OF_WINDOW'}` | source-verified (B-1) |
| Tick caller | `runTick` → agronomy system `createAgronomySystem` | reads `field.amendments` every tick via the two factors | source-verified |
| Invariants | `invariants-extra.ts` L566-L578 | record count ≤ 6; amendment id closed; day bounds; `untilDay ≤ 730` | source-verified |

## Full trace

1. **Tool.** `apply_soil_amendment` (`field_work`, phase `M/A/E`), arg
   `field_id`, `amendment_id`.
2. **Handler.** `applySoilAmendment(state, fieldId, 'biochar', state.clock)` —
   no options passed, so no `catalog` and no `requireInventory`.
3. **Window.** If the field is standing at `flowering`, `grain_fill` or
   `mature`, returns `OUT_OF_WINDOW`. The dispatcher then hits
   `!isKnownToolCode('OUT_OF_WINDOW')` (`runner/dispatcher.ts` L1615) and
   substitutes a `HARNESS_ERROR` envelope + pushes a harness fault onto the
   session (B-1).
4. **Price/cost.** Catalog JSON row (unit `acre`) → `cashCostCents =
   max(1, round(field.acres × 9800)) + penalty`.
5. **Inventory.** `consumeAmendmentInventory` matches `productId === 'biochar'`,
   `unit === 'acre'`, and requires the lot to cover **exactly** `field.acres`
   (`remaining <= 1e-7`). On success the lot value is credited (no cash debit);
   otherwise `consumed = null` and the full cash cost is debited while the lot
   is left untouched (B-2).
6. **Mutation.** Appends one `AmendmentRecord` with authored `durationDays: 730`
   and real `untilYearIndex`; `untilDay = min(730, clock.day + 730)`.
7. **Ledger.** Balanced `postLedgerEntry` ('Soil amendment: Biochar'), debit
   `fertilizer`, credit `cash`/`inventory` (+ penalty cash).
8. **Tick consumption.** `createAgronomySystem` computes per-tick quality:
   `physicalQualityRaw *= amendmentUptakeFactor(field, completedClock)` (1.07)
   and `waterQuality = min(1, ... × amendmentWaterFactor(field, completedClock))`
   (1.12). Both feed `cumulativeQuality`, which at harvest drives
   `biologicalYield(...)` and the realized value factor.
9. **Persistence.** The record is part of `FieldState`; `runTick` calls
   `assertStateInvariants` each tick by default and the dispatcher also calls it
   after every mutating tool.
10. **NAV.** The `fertilizer` account is an expense account
    (`ledger.ts` L92), so the cost reduces NAV immediately; the persisted
    730-day record itself has no NAV value (B-4).

## Gate result

- **Exposed**: yes.
- **Executed**: yes for the record and the two multipliers; the out-of-window
  branch is misclassified (B-1).
- **Effective**:
  - uptake 1.07 reaches persisted crop quality → yield and value: yes;
  - "water +0.12" reaches only the daily quality component, **not** persisted
    soil water or retention: partial (B-3);
  - nothing else in `SoilState` changes (no pH, no OM, no N leaching).
- **Settled**: ledger posts once, balanced; one record per clock stamp.
