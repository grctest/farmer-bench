# Findings and fixes

Re-derived source-first on 2026-12-29 for
`prompts/scenario-prompts/42-bin-silo-steward-farmer.md`. All findings are
`source-verified`; no runtime probe was run.

| Id | Severity | Finding | Fix | Evidence |
|---|---|---|---|---|
| F-01 | High | Pest-contamination buyer gate enforced on haul only | Route `storagePestBuyerGate` through every sale outlet | source-verified |
| F-02 | Critical | Storage-assignment invariant rejects pounds oilseed lots and wet lb clocks | Exempt oilseed weight lots / test-weight basis in invariant | source-verified |
| F-03 | Medium | `prep_bin` idempotency keys on year only — no in-year re-prep or bait upgrade | Key idempotency on full year+day and allow re-prep when stale or `baited` changes | source-verified |
| F-04 | Medium | `binPrepStampMatchesYear` discards 180-day freshness at the year boundary (M-42-3 residue) | Compare absolute run-day elapsed only | source-verified |
| F-05 | Medium | `manage_storage action=move` capacity math is unit-blind for lb oilseed | Convert with `oilseedLbPerBushel` as `store_grain` does | source-verified |
| F-06 | Low | `get_bin_safety_status` uses raw weather + air-temperature grain fallback | Use `weatherForRead` and the provisional warm-grain assumption | source-verified |
| F-07 | Medium | Wet non-malting/feed barley is shrunk twice in one Night | Exclude storability-bearing grain from one of the two shrink passes | source-verified |

---

## F-01 — High — Pest-contamination gate is wired to hauling only

**Where.** `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`
(defined ~L778) has exactly one caller: `src/farmbench/engine/crop-haul.ts`
(L542, `applyHaulWorkOrder`). No reference exists in
`src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
`src/farmbench/tools/registry/logistics.ts` (`settle_elevator`),
`src/farmbench/engine/direct-channels.ts`, or
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight`.

**Impact.** A lot stamped `pestContaminated` by
`storage-logistics.ts#advanceStoragePestsNight` sells cleanly through
`sell_spot`, `sell_direct`, `settle_elevator` and resting limit orders. The
documented contract ("refuses a contaminated lot at sale or haul") and the paid
`bait` recovery both lose their bite: only hauling forces the recovery.

**Fix.** Move the pest check into the shared sale gate
(`src/farmbench/engine/market-sale-paths.ts` — the same place
`settledLotPriceCents` builds its verdict) or into the shared
`lotSettlementGuard` in `src/farmbench/tools/settlement-guard.ts`, and remove
the haul-only duplicate. Every outlet that calls `settledLotPriceCents`/
`lotSettlementGuard` then refuses with `PEST_CONTAMINATED_LOT` and
`enablingTool: 'manage_storage'`.

**Regression scenarios.**

- Positive: a lot whose structure pest population reached 40
  (`pestContaminated: true`) is refused by `sell_spot`, `sell_direct` and
  `settle_elevator` with `PEST_CONTAMINATED_LOT` naming `bait`; after
  `manage_storage action=bait`, all three outlets succeed.
- Negative: a clean lot (`pestContaminated` undefined) is never refused by the
  new gate; and a contaminated lot still settles through a legacy path only if
  the gate is explicitly bypassed in a fixture (no such bypass in production).

---

## F-02 — Critical — Storage invariant rejects pounds oilseed lots

**Where.** `src/farmbench/engine/state/invariants.ts#assertStorageAssignments`
(~L919):
- L946 requires `lot.unit === 'bu'` for any lot carrying a wet-holding clock;
- L985 throws when `structure.capacityUnit !== lot.unit`.

Both contradict the oilseed bridge: `isoilseed` harvest stamps a wet-holding
clock onto `unit:'lb'` sunflower lots (`crop-completion-harvest.ts` →
`withWetHoldingClockAtHarvest`), and `store_grain`/`moveStorageLot` accept a
`lb` oilseed lot into a `bu` bin (`isOilseedWeightLot`).

**Impact.** `dispatcher.ts#invokeTool` (L1660) and
`scheduler/index.ts` (L1601) both call `assertStateInvariants` after a commit.
Harvesting a wet sunflower lot (or `store_grain`ing a dry one into the starter
`grain_bin_hopper`) throws and the tool/scheduler path fails with
`INVARIANT_VIOLATION` — a harness-level abort for the pound-denominated
oilseed branch. The direct-handler test
(`tests/unit/entity-readiness/crops-sunflower.test.ts` "SF-01") never calls
the invariant, so it passes while the real dispatcher path fails.

**Fix.** Teach `assertStorageAssignments` the same oilseed basis `store_grain`
uses: accept a `lb` oilseed lot (`isOilseedWeightLot`) in a `bu` structure and
allow its wet-holding clock; compute any occupancy equality on the
`oilseedLbPerBushel` basis. Alternatively normalise an oilseed lot to bushels
at bin entry and convert back on removal.

**Regression scenarios.**

- Positive: `store_grain` a 3,000 lb sunflower lot into `grain_bin_hopper`
  through the dispatcher (`assertStateInvariants` on the returned state passes).
- Negative: a non-oilseed `lb` lot (e.g. a produce lot) is still refused, and a
  `bu` lot with a negative or non-finite wet clock is still rejected.

---

## F-03 — Medium — `prep_bin` cannot re-arm within a year

**Where.** `src/farmbench/tools/registry/storage.ts#prepBin` (~L856–877): the
early return tests only `structure.lastBinPrepYearIndex ===
state.clock.yearIndex` (day is ignored) and returns `alreadyPrepped: true,
costCents: 0`.

**Impact.** After the first prep of a year:
- `baited:false → baited:true` cannot be applied (0.6 → 0.45 multiplier lost);
- a prep older than `BIN_PREP_FRESH_DAYS` (180) cannot be refreshed, and
  `binPrepSpoilageMultiplier` charges the stale stamp at 1.0 for the rest of the
  year with no recovery path;
- an agent cannot prepare a bin again after emptying and refilling it.

**Fix.** Key idempotency on the full `(yearIndex, day)`; allow a fresh `prep_bin`
when the existing stamp is stale (`!binPrepStampMatchesYear`), when `baited`
differs, or when the bin is empty again (i.e. drop the year-only short-circuit).

**Regression scenarios.**

- Positive: prep day 100 `baited:false`, then `prep_bin baited:true` day 101
  succeeds (second 2,500c debit) and Night uses 0.45.
- Negative: two identical `prep_bin` calls on the same day still return
  `alreadyPrepped` with no second debit; a full bin still refuses.

---

## F-04 — Medium — 180-day prep freshness collapses at the year boundary (M-42-3 residue)

**Where.** `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear`
(~L804): `if (lastBinPrepYearIndex !== clock.yearIndex) return false;`
despite `BIN_PREP_FRESH_DAYS = 180` and the absolute-day `elapsed` arithmetic
below it.

**Impact.** A bin prepped in Nov/Dec loses its multiplier on 1 Jan even though
it is only a few days old; grain carried across the year boundary cannot be
re-prepped (occupied), so the steward loses the conditioning edge for the whole
carry-over period.

**Fix.** Drop the yearIndex equality and rely on the absolute-run-day `elapsed`
window (`elapsed >= 0 && elapsed <= BIN_PREP_FRESH_DAYS`), retaining the
future-date guard and the existing empty-bin threshold.

**Regression scenarios.**

- Positive: prep year 0 day 300; at year 1 day 10 (`elapsed == 75 ≤ 180`) the
  Night multiplier is still 0.6/0.45.
- Negative: prep year 0 day 300; at year 1 day 200 (`elapsed > 180`) the
  multiplier is 1.0; a future-dated stamp is still 1.0.

---

## F-05 — Medium — `manage_storage action=move` capacity math ignores lb↔bu conversion

**Where.** `src/farmbench/tools/registry/storage.ts#moveStorageLot` (~L2200):
`if (moveLot.quantity > availableBu)` compares pounds to bushels, and
`storedQuantityInStructure` sums raw quantities without a test-weight basis
(contrast `store_grain`, which converts with `oilseedLbPerBushel`).

**Impact.** An oilseed `lb` lot needs 30× the real bin capacity to move; a
legal move is refused as `UNSAFE_STORAGE` and an over-capacity bin can be
accepted if a cavity exists. Also applied on the same `grainStorageView`
occupancy slice (`lot.unit === structure.capacityUnit` filter hides lb oilseed).

**Fix.** Add a shared `binOccupancyBu(inventory, structureId, oilseedLbPerBushel)`
helper used by `store_grain`, `moveStorageLot`, `storageIntakeRuleReadout` and
`grainStorageView`, converting lb oilseeds on `oilseedLbPerBushel`.

**Regression scenarios.**

- Positive: move a 60,000 lb sunflower lot into a 1,000 bu bin (2,000 bu
  equivalent exceeds capacity → `UNSAFE_STORAGE`), and move 3,000 lb (100 bu)
  → `OK` with `remainingCapacityBu: 900`.
- Negative: a 1,000 bu corn lot still needs full 1,000 bu and does not move
  into a 900 bu free bin.

---

## F-06 — Low — `get_bin_safety_status` uses a stale air authority

**Where.** `src/farmbench/tools/registry/infrastructure.ts` (`get_bin_safety_status`,
~L539): `weatherForRunDay(...)` and
`lot.grainTemperatureC ?? air.airTemperatureC`.

**Impact.** The bin-safety read can disagree with `get_storage_status` and the
aeration engine (which use `weatherForStateRead` and treat air temperature
never as grain temperature); mycotoxin/dust risk can be under- or over-stated.

**Fix.** Reuse `weatherForRead(state, context)` (engine weather resolver) and
the `PROVISIONAL_WARM_GRAIN_TEMP_C` fallback with a source label, as
`get_storage_status` does.

**Regression scenarios.**

- Positive: an unmeasured lot reports `grainTemperatureSource:
  'provisional_assumption'` and a heating flag consistent with
  `get_storage_status`.
- Negative: a recorded `grainTemperatureC` still wins over the assumption.

---

## F-07 — Medium — Wet non-malting/feed barley shrinks twice in one Night

**Where.** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
(generic `storability` branch) runs at Night
(`src/farmbench/engine/agronomy.ts` ~L2401) on any lot with a `storability`
record; `market-system.ts` Night shrink also runs on the same grain lot.
Harvest stamps `storability` onto wet barley
(`crop-completion-harvest.ts` `grainStorageQuality`). Only the
`malting`/`feed` early-return branch skips the quantity shrink.

**Impact.** Double decrement of quantity/value in one Night for a wet barley
lot settled as `US No. 1`/`US No. 2`, so the "one writer per quality path"
invariant is broken.

**Fix.** Skip quantity shrink in `advanceStoredCropQuality` for any
`unit === 'bu'` grain/oilseed lot (let the Night grain pass own quantity and
`storageQuality.storageLossPct` for those) or exclude storability-bearing grain
from one pass explicitly; keep agronomy owning roots/forage/produce.

**Regression scenarios.**

- Positive: a wet barley lot (grade `US No. 1`, `storability: 0.4`) run through
  one Night loses quantity only by `grainNightShrinkLoss`, and
  `storageLossPct` is written once.
- Negative: a root lot (potato) still loses quantity through
  `advanceStoredCropQuality` only.

---

## Resolved since the prior audit (re-verified)

- **H-42-1 (caller-controlled aeration cost)** — `source-verified`: both
  `aerateGrainLot` and `aerateStorage` use the engine constants
  (`AERATION_FAN_COST_CENTS_PER_HOUR`, `AERATION_EXCHANGE_RATE_PER_HOUR`),
  ignoring and echoing caller values.
- **M-42-2 (heating shrink)** — `source-verified`: `market-system.ts` prices
  `siloHeatingLossBu` and emits `SILO_HEATING` with `realizedLossCents` and
  `enablingTool: 'manage_storage'`.
- **M-42-3 (partial)** — `source-verified`: empty-bin fraction now enforced both
  in `prepBin` and at Night (via `storedQuantity`); the year-keyed stamp remains
  open as F-03/F-04.

---

## Implementation status (2026-12-30)

All seven findings were implemented in `src/` and re-verified against the
current tree. `bun test` on the two targeted files and `bunx biome check` on
the touched files both pass.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` (composes `storagePestBuyerGate`); `src/farmbench/engine/markets.ts` sale path; `src/farmbench/engine/market-system.ts#tryFillLimitOrderNight` | `tests/unit/agent-readiness-v6-bin-silo-steward.test.ts` F-01 (3 tests: spot, direct+elevator, clean+bait recovery) | A `pestContaminated` lot is refused with `PEST_CONTAMINATED_LOT` and `enablingTool: 'manage_storage'` at every sale outlet, not just haul. |
| F-02 | Critical | Implemented and verified | `src/farmbench/engine/state/invariants.ts#assertStorageAssignments` (`isOilseedWeightLot`, `oilseedLbPerBushel`) | F-02 in v6 test (3 tests: wet lb oilseed passes, `store_grain` passes invariant, non-oilseed lb / bad clock still throw) | A pounds oilseed lot in a `bu` bin is accepted, with occupancy normalised on the test-weight basis. |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts#prepBin` | `tests/storage-bin-prep.test.ts` prep_bin idempotency suite (4 tests); F-04 `prep_bin` re-arm test | `prep_bin` is idempotent only for the same `(year, day)` stamp and same `baited` flag; a later day or bait upgrade charges again. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear`, `#binPrepFreshDaysRemaining` | `tests/storage-bin-prep.test.ts` bin-prep spoilage stamp + status suites; F-04 tests in v6 test + cross-year Night shrink test | Prep freshness is measured on absolute run days (`year*365+day`), so an in-window stamp survives the year boundary. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#binOccupancyBu`; `src/farmbench/tools/registry/storage.ts#moveStorageLot`; `src/farmbench/engine/observe-views-slices.ts#grainStorageView` | F-05 in v6 test (3,000 lb moves with `storedBushels: 100`; 60,000 lb refused `UNSAFE_STORAGE`) | Move capacity and desk occupancy use the shared bushel basis for pounds oilseed lots. |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status` (`weatherForStateRead`, `PROVISIONAL_GRAIN_TEMPERATURE_C`) | F-06 in v6 test (unmeasured -> `provisional_assumption`, recorded reading -> `lot_reading`) | Bin-safety read resolves the same regime-aware weather and never uses air temperature as grain temperature. |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`nightGrainOwned`) | F-07 in v6 test (sweep keeps quantity/value, single Night shrink, invariants pass) | Bushel/oilseed lots no longer lose quantity/value in the agronomy storability sweep; the Night grain pass is the single quantity shrinker. |

No `lat.md` edits were required: existing claims (`storagePestBuyerGate`
refuses a contaminated lot at sale or haul; `advanceStoredCropQuality` owns the
storability sweeps) now match the implemented behaviour.

### Commands run

- `bun test tests/unit/agent-readiness-v6-bin-silo-steward.test.ts tests/storage-bin-prep.test.ts` -> 19 pass, 0 fail (81 assertions)
- `bunx biome check --write tests/unit/agent-readiness-v6-bin-silo-steward.test.ts tests/storage-bin-prep.test.ts` -> formatted
- `bunx biome check <touched files>` -> 0 errors (3 pre-existing `noShadow` warnings in unrelated symbols)
