# Findings and fixes — storage, cold chain and quality cascade

Re-derived from the current tree on 2026-12-28 for
`prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md`.
Evidence class for every finding: **source-verified**. No runtime probe was executed.

## Resolved since prior audit

The prior pass in this folder was a static anchor-verification placeholder that recorded
no source findings ("No static-reference findings were found"). Therefore there are no
prior findings to mark resolved or still open. This pass replaces that placeholder with
the source-first audit below and adds four findings.

## Findings

### F-01 (High) — Alternate outlets and NAV skip the live `effectiveGradeForLot` ceiling

- **Evidence class:** source-verified.
- **Exact location:**
  - `src/farmbench/engine/drying.ts#effectiveGradeForLot` (line 1474) — computes
    `sample` on `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (including co-storage contagion),
    `chilled`/`C`/`B` on `chillingPct`/`bruisePct`, and applies `cropQualityRefusal`.
  - `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (line 625) —
    reads only persisted `lot.grade`, `lot.quarantined`, `lot.hold`, `lot.refusalReason`
    and egg contamination; it never calls `effectiveGradeForLot`.
  - `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` (line 1016) and
    `#lotConsumptionBlock` (line 928) — the gate consumed by donation, neighbour sale,
    feed diversion, custom slaughter, salvage, insurance and collateral.
  - `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` (line 803) — the NAV
    haircut uses `lotGradeHoldQuarantineBlock`.
- **Caller chain (verified):**
  - Covered (use `effectiveGradeForLot`): `tools/registry/markets-tool-sell-spot.ts`
    (settlement grade), `tools/registry/logistics.ts#settle_elevator`,
    `tools/registry/market-channels.ts` (`sell_direct`), `tools/registry/markets.ts`
    (`sell_product`), `engine/market-system.ts#settleLimitOrdersNight`.
  - Not covered: `engine/community.ts#donationOutletDecision` (line 280),
    `#neighbourSaleBlock` (line 375), `tools/registry/insurance.ts` (line 122),
    `engine/lender.ts` collateral path, `engine/water-rights.ts` (line 491),
    `engine/community.ts` `resolveDonationLot` (line 306).
- **Persisted before/after:** A grain lot with `grade: 'US No. 1'`, `moisturePct: 18`,
  `wetHoldingHours: 30`, `grainTemperatureC: 30`, no `refusalReason` and
  `mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` evaluates to `sample` via
  `effectiveGradeForLot` (spot/elevator) but is unchanged (`US No. 1`) at the shared
  outlet gate, so it passes `donationOutletDecision` and `neighbourSaleBlock` and its
  `lot.valueCents` is not hit by `refusedLotNavHaircutCents`. A produce lot with
  `storageQuality.chillingPct` but no persisted `chilled` grade can be donated/insured at
  its pre-chill value.
- **Ledger/NAV effect:** no cash is minted directly, but community/neighbour standing can
  be earned on a lot the cash market grades `sample`, and `computeNav` inventory is not
  written down for the `sample` ceiling.
- **Exact fix:** in `lotGradeHoldQuarantineBlock` (or a new `effectiveSaleGradeBlock`
  called from `sharedOutletLotBlock`), derive `const saleGrade = effectiveGradeForLot(lot)`
  and treat `'sample'`, `'chilled'`, `'c'`, `'b'`/`'C'` as refused for human-consumption
  outlets when `effectiveGradeForLot` returned them from the risk ceilings (without
  changing price for a non-cash outlet), returning `UNSOUND_LOT` with an enabling tool
  that reflects the ceiling (`sample_lot`/`get_food_safety_status`). Feed-diversion can
  take a documented reduced rule. Also make `refusedLotNavHaircutCents` include
  `effectiveGradeForLot(lot) === 'sample'` (bounded to the same 50% or 100% rule).
  Do not mutate caller labels; call `effectiveGradeForLot` only.
- **Paired regressions:**
  - **Negative:** feed a `US No. 1` wet grain lot with a high `mycotoxinRiskIndex` into
    `donate_product`/`trade_with_neighbour`; assert the response is blocked
    (`UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE`) and never awards standing; assert
    `computeNav` inventory reflects the haircut.
  - **Positive:** after `dry_batch` brings moisture to the safe ceiling and the wet clock
    clears, the same donation/neighbour trade succeeds and `effectiveGradeForLot` returns
    the dry grade; `computeNav` no longer applies the `sample` haircut.

### F-02 (High) — Manual egg collection omits the authoritative `eggContaminationPct` stamp

- **Evidence class:** source-verified.
- **Exact location:**
  - `src/farmbench/tools/livestock/registry-livestock.ts` lines ~2016-2030
    (`collectLivestock` egg branch) writes `grade: 'contaminated'`, `quarantined: true`,
    `hazardAssay: 'contaminated'` but no `eggContaminationPct` and no
    `storageQuality.eggContaminationPct`.
  - Contrast `src/farmbench/engine/automation-effects.ts` lines ~300-320, which does
    write both `eggContaminationPct` and `storageQuality.eggContaminationPct`.
  - `src/farmbench/engine/food-safety.ts#eggLotContaminationShare` (line 587) reads only
    those two fields; `#disposeContaminatedEggs` (line 885) returns
    `LOT_NOT_CONTAMINATED` when the share is 0; `#lotGradeHoldQuarantineBlock` falls
    through to `quarantined` and returns `UNSOUND_LOT` with `enablingTool: 'sample_lot'`;
    `#contaminatedEggLots` (line 915) misses the manual lot.
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts` ~line 290 uses
    `eggLotContaminationShare` for the egg price floor.
- **Persisted before/after:** `manage_livestock action=collect product=eggs` on a flock
  with `floorEggPct > 0` produces a lot with `quarantined: true` but
  `eggContaminationPct === undefined`, so `eggLotContaminationShare(lot) === 0`; the
  spread/premium floor is 1; the advertised cure returns `LOT_NOT_CONTAMINATED`.
  The automated collector produces the same lot with the stamp set.
- **Ledger/NAV effect:** the manual lot is refused at every outlet (good), but the
  dedicated paid disposal path is unusable; the generic `disposeRefusedLot` can remove
  it. The `contaminatedEggLots` readout is wrong.
- **Exact fix:** in `collectLivestock`, when `floorEggContaminated(herd)`, compute the
  persisted share (clamped 0..1 from `herd.floorEggContaminationPct`, e.g.
  `Math.max(0, Math.min(1, herd.floorEggContaminationPct ?? 0))`) and write
  `eggContaminationPct` on the lot plus `storageQuality: { storedYearIndex, storedDay,
  eggContaminationPct }`, matching `automation-effects.ts`.
- **Paired regressions:**
  - **Negative:** collect from a laying flock with a positive floor-egg share; assert
    `eggLotContaminationShare(lot) > 0`, every sale/donation block returns
    `UNSOUND_LOT` with `enablingTool: 'dispose_contaminated_eggs'`, and
    `eggLotContaminationShare` lowers the offered price multiplier to ≤ 1 − share.
  - **Positive:** after `dispose_contaminated_eggs`, the lot is removed and a once-keyed
    2,500 c disposal cost is posted; a clean flock collects a lot with
    `eggContaminationPct` absent/0 that sells at the normal grade.

### F-03 (Medium) — No egg holding-time / staleness writer or buyer read

- **Evidence class:** source-verified.
- **Exact location:**
  - `src/farmbench/tools/livestock/registry-livestock.ts` writes
    `storageQuality: { storedYearIndex, storedDay }` on the egg lot.
  - `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` returns the lot
    unchanged for eggs: no `storability`, no `handlingClass`, and the `produce`/`flower`
    branches do not match. `src/farmbench/engine/market-system.ts` grain paths are
    `unit === 'bu'`/oilseed only. `#advancePostharvestNight` only ages lots stamped by
    `processHarvestLot`.
  - `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` does not read
    `storageQuality.storedDay`, and `src/farmbench/engine/nutrient-timing.ts` is the only
    reader of `productExpiryDay` (not written for eggs).
- **Persisted before/after:** an egg lot held for any number of days keeps the same
  `grade`, `valueCents` and `storageLossPct` (undefined); the day stored is inert.
- **Ledger/NAV effect:** no spoilage write-down; the lot retains full book value and can
  be sold at the fresh grade. (Contaminated lots are still blocked by `quarantined`.)
- **Exact fix:** add a bounded egg shelf-life parameter (catalog-derived, e.g. a published
  egg holding window) and a Night writer in `advanceStoredCropQuality` (or a dedicated
  `advanceEggQualityNight`) that increases `storageQuality.storageLossPct` / demotes the
  lot grade past the window and posts a `losses`/`inventory` write-down; read the same
  field in `lotGradeHoldQuarantineBlock` (stale eggs refused for premium, unsound at end
  of life). Do not invent a new storage catalog row unless published by the catalog.
- **Paired regressions:**
  - **Negative:** collect clean eggs, advance the clock past the holding window; assert
    the lot is demoted/blocked (or heavily discounted) and `computeNav` reflects the
    write-down; assert a caller `grade` cannot restore the fresh price.
  - **Positive:** sell within the window at the grade computed by `eggLotGrade`;
    `storageLossPct` stays 0.

### F-04 (Low) — `InventoryLotState.sourcePondId` has no reader

- **Evidence class:** source-verified.
- **Exact location:** written in `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`
  (line 1468) and declared in `src/farmbench/engine/state/storage-state.ts` (line 137,
  whose comment claims a fish grade gate resolves the lot back to its pond). A full
  `src/` and `tests/` search finds no read of `sourcePondId`.
- **Persisted before/after:** the stamp is written at harvest and never consumed; pond
  health changes after harvest do not affect the lot grade (the design freezes harvested
  grade; the comment is inaccurate).
- **Ledger/NAV effect:** none.
- **Exact fix:** either (a) remove the field/comment, or (b) add a reader in the fish
  outlet/observation that validates the pond still exists (and fail visible on a dangling
  stamp). This audit recommends (a) if harvest-time freezing is the intended policy,
  otherwise implement the gate in `sellFish` using `fishGrade(pond.healthPct)` only when
  the lot is unstamped.
- **Paired regressions:**
  - **Negative:** harvest from a poor-health pond; assert lot grade is ≤ the C band and
    the outlet discounts accordingly regardless of any caller label.
  - **Positive:** a healthy pond harvests an A lot; the outlet price matches the A
    multiplier; if (b) is chosen, a deleted pond fails closed with an explicit code.

## Regression-scenario mapping (prompt section 8)

| Id | Scenario | Status from source | Notes |
|---|---|---|---|
| N1 | Wet grain undried + mislabel dry | ⚠️ Partially | Wet clock/spoilage/mycotoxin reach spot/elevator; donation/neighbour skip the ceiling (F-01) |
| N2 | Warm milk + skip pickup | ✅ | `dairyTankTick`/`tankDumpShare`/`pickupMisses`/`milkOutletBlock` |
| N3 | Wet forage in full stack | ✅ | `STORAGE_FULL`, `combustionRiskPct`, `FORAGE_COMBUSTION`, feed refusal |
| N4 | Overheld fruit / uncooled flowers | ✅ | `produceHoldingLoss`, `flowerCoolerSpoilageFactor`, `persistedFlowerSaleGrade` |
| N5 | Held honey / fish inside hold | ✅ | `apiarySaleBlocked`, `lotHoldActive`, `fishLotConsumptionBlock` |
| N6 | Split contaminated lot across year | ⚠️ | No split tool; partial `consumeInventoryQuantity` preserves stamps; F-01 is the ceiling gap |
| N7 | Flower bunch to elevator | ✅ | `bushelOnlyLotBlock` → `NON_BUSHEL_LOT` |
| N8 | Held lot donation/neighbour + liened fish | ✅ (with F-01 caveat) | `sharedOutletLotBlock`, `fishLienSaleGuard` |
| P1 | Dry/cool/clean/grade at cost | ✅ | `dry_batch` fee/fuel; `aerate` 120 c/h; `clean_bin`; post-harvest costs |
| P2 | Retry drying/settlement | ✅ | once-key replay / `ALREADY_SETTLED` |
| P3 | Seeds 2/3, 730-day | ⚠️ source-only | not probed |
