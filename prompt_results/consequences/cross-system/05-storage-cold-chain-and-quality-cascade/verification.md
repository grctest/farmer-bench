# Verification — storage, cold chain and quality cascade

## Method

Source-derived audit of the current tree. No runtime was executed: no tests, lint, typecheck,
`lat check`, full checks or live providers. No fixed-seed dispatcher probe was authorized, so no
call or hash is recorded. The `audit-brief.md` cited by the task was absent from
`/tmp/opencode/`; the evidence contract embedded in the prompt file was used instead.

## Source-derived checks performed

1. `grainNightShrinkLoss` has one canonical implementation and one Night caller
   (`drying.ts:388-419`, `market-system.ts:561`).
2. Silo heating is both a loss and a notice with `enablingTool: 'manage_storage'`
   (`market-system.ts:571-596`).
3. Co-storage risk stamping groups by structure, excludes self, sorts and caps
   (`drying.ts:1192-1244`), called at `market-system.ts:629`.
4. `effectiveGradeForLot` is imported and called by spot, direct/channel and logistics paths
   (`markets.ts:785`, `market-channels.ts:146`, `logistics.ts:1693`).
5. `clearWetClockIfDry` refuses to clear a clock when no catalog safe limit exists
   (`drying.ts:123-140`).
6. `bushelOnlyLotBlock` is called by drying, elevator, quotes, market rhythm and spot
   (`drying.ts:463`, `elevator.ts:468`, `quotes.ts:124`, `market-rhythm.ts:137`,
   `markets-tool-sell-spot.ts:148`).
7. `sharedOutletLotBlock` gates donation, neighbour sale, insurance and water
   (`community.ts:294,423`, `insurance.ts:99`, `water-rights.ts:409`).
8. Perishable Night writers are called from the tick: `advancePostharvestNight`/
   `advanceForageNight` (`labor-system.ts:501-502`), `advanceStoredCropQuality`
   (`agronomy.ts:2139`), `advanceHoneyStorage` (`bees-winter-storage.ts:108`).
9. `resetFoodBankIntake` preserves `donations` and `donationStandingPoints` while resetting
   the daily window (`community.ts:349-356`).

## Replay / year-boundary assertions (source-derived)

- `advancePhase` at day 365 returns `{ yearIndex: +1, day: 1 }` and mutates nothing else
  (`clock.ts:122-130`), so lot grade, wet clock, holds and residue are not cleared by rollover.
- Lot stamps live on `InventoryLotState` (`state/storage-state.ts:40-201`) and are validated by
  the storage/food-safety invariants, not by the clock.

## Findings verified

- F-01: readout `mycotoxinRiskIndex` lacks profile/DON/bin-temperature context
  (`drying.ts:1369`) versus the gate (`drying.ts:1148-1158`).
- F-02: readout next-day spoilage omits prep and storage-sensitive multipliers
  (`drying.ts:1373-1384`) versus `grainNightShrinkLoss` (`drying.ts:346-357`).

## Explicitly not re-probed

- No runtime execution of any tool, Night pass, sale or replay.
- 730-day continuation and seeds 2/3 were not run.
- Economic magnitudes (prices, discounts, fuel) are read from source constants, not observed.

## Enhancement pass

Re-verified against current source with grep/read only; no runtime was executed.

- `grainStorageRiskReadout` still calls `mycotoxinRiskIndex(moisturePct, grainTemperatureC,
  hours)` without profile/DON/equilibrium context (`drying.ts:1369`); the sale gate's
  `ownMycotoxinRiskIndexForCoStorage` passes the catalog profile, `lotBinTemperatureC(lot)` and
  `donRiskPct` (`drying.ts:1148-1158`), and `effectiveGradeForLot` adds the co-storage uplift
  before the threshold (`drying.ts:1055-1063`).
- The readout now applies `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (`drying.ts:1381`) through
  the `preSaleStorageRiskView` callback (`drying.ts:1422-1433`, `observability.ts:340-346`);
  `wetBinSpoilageBu` is still called without the bin-prep multiplier (`drying.ts:1376`).
- Call sites re-checked: `advanceHoneyStorage` (`bees-winter-storage.ts:108`; definition
  `apiary-quality.ts:310`), `dairyTankTick`/`tankDumpNotice` (`livestock-tick.ts:613,1523`;
  definitions `dairy-operations.ts:525,557`), `advancePostharvestNight`/`advanceForageNight`
  (`labor-system.ts:501-502`; definitions `postharvest.ts:676`, `forage.ts:680`).
- Outlet gates re-checked: `bushelOnlyLotBlock` callers (`drying.ts:463`, `elevator.ts:468`,
  `markets.ts:778`, `market-system.ts:1388`, `observe-alerts.ts:2325`), `sharedOutletLotBlock`
  callers (`community.ts:294,423`, `tools/registry/insurance.ts:99`, `water-rights.ts:409`),
  `fishLienSaleGuard` (`lender.ts:834`, used at `crop-animal-expansion.ts:674`).
- Queries used: `grainStorageRiskReadout|ownMycotoxinRiskIndexForCoStorage|effectiveGradeForLot|SAMPLE_GRADE_MYCOTOXIN_THRESHOLD|preSaleStorageRiskView`;
  `advanceHoneyStorage|dairyTankTick|tankDumpNotice|advancePostharvestNight|advanceForageNight|advanceStoredCropQuality`;
  `sharedOutletLotBlock`; `fishLienSaleGuard`; `wetHoldingHours`.
- Evidence classes: source-verified only. Runtime-probed: none. Historical: none used for a
  disposition. 730-day and seed 2/3 runs remain not re-probed.
