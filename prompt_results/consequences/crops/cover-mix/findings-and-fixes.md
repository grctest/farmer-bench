# Findings and fixes — cover mix (`cover_mix`)

Severity scale: **Critical** core loop broken / settlement impossible; **High**
major published consequence missing or wrong; **Medium** partial gap or inverted
incentive; **Low** observation / edge / terminology. All findings are
`source-verified` or `committed-artifact`; no runtime probe was run.

## Resolved since prior audit

The prior pass (`prompt_results/consequences/crops/cover-mix/` from the previous
audit) listed ten findings. Re-deriving from current source:

| Prior id | Status | Current implementation / evidence |
|---|---|---|
| F1 zoned termination loses credit | **Still open** | `crop-zone-commit.ts#applyZoneDECommit` `case 'terminate_cover'` still calls `terminateZoneCover` only; scheduler still skips `applyFieldOperationCompletion` when `deGated && deZoned`. |
| F2 intercrop window + repeat claim | **Still open** | `intercropping.ts#plantIntercrop` has no window/soil gate and sets `forageKgHa += 6178`; `terminateIntercrop` is flat 43 kg/ha with no history/watermark. |
| F3 grazing depletion erased nightly | **Still open** | `agronomy.ts` still sets `forageKgHa = coverMixBiomassKgHa(coverStand)` every tick for `cover_mix`. |
| F4 cover mix sellable as hay | **Still open** | `forage.ts#FORAGE_CROPS.cover_mix` and `COVER_FORAGE_STANDS` remain; `sell_forage` pays. |
| F5 no year-boundary carryover marker | **Still open** | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` still only `pumpkin` / `dry_bean`. |
| F6 seedbank rises under standing cover | **Still open** | `agronomy.ts` `advanceWeedSeedbank({ escaped: stand exists && !weededRecently, coverCrop: true })` → +0.01/day net. |
| F7 whole-field alert points at `terminate_intercrop` | **Still open** | `intercropAlerts` still emits `enablingTool: 'terminate_intercrop'` for a whole-field cover. |
| F8 intercrop seam has no machine/operator binding | **Still open** | `plantIntercrop` / `terminateIntercrop` / `grazeCoverCrop` still only `pay()` cash. |
| F9 `get_intercrop_status` hides whole-field covers | **Still open** | Still filters `field.intercrop !== undefined`. |
| F10 zoned history row blocks later whole-field credit | **Still open** | `applyCoverTermination` still keys `coverCreditAlreadyPosted` off `hasHistoryRecordForCropYear`. |

No prior finding is resolved in the current tree. New findings in this pass:
F11–F17 below.

## Findings (severity ranked)

### F1 — High: Zoned `cover_mix` termination never posts the service credit, soil N, residue or seedbank suppression

- **File / symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
  (`case 'terminate_cover'`); `src/farmbench/engine/crop-zones.ts#terminateZoneCover`.
- **Caller chain:** `terminate_crop` → `createZonedTerminateWorkOrder`
  (`tools/registry-work-orders.ts`) → order carries `zones` →
  `scheduler/index.ts` skips `applyFieldOperationCompletion` for zoned D/E ops
  (`deGated && deZoned`) → `applyZoneDECommit` → `terminateZoneCover`.
- **Persisted before → after:** `zone.cropStand` removed; `zone.standStatus =
  'terminated'`; `priorCropHistory` gains `{ cropId: 'cover_mix', yieldPerAcre: 38 }`.
  No `field.soil` change, no `weedSeedbank × 0.85`, no `fieldHistory` credit row,
  no ledger posting, no `serviceCreditPostedYearIndex`.
- **Ledger / NAV effect:** `5,000 × acres` (200,000¢ on the 40-acre opening) is
  never posted; `soilServiceCreditCents` stays 0 for the zoned path.
- **Fix:** in `applyZoneDECommit` `case 'terminate_cover'` for `cropId ===
  'cover_mix'`, extract the body of `applyCoverTermination` into a shared helper
  `settleCoverMixTermination(state, fieldId, zoneIds, clock)` that: (a) applies
  the acre-weighted N credit through `applyNutrients`, (b) adds residue
  `0.6 × biomass`, (c) multiplies targeted-zone `weedSeedbank` by `0.85`,
  (d) writes `fieldHistory` once per crop year, and (e) posts the
  `5,000 × field.acres` service credit once (guarded by
  `hasHistoryRecordForCropYear` / `soilServiceCreditCents` memo). Use that helper
  from both whole-field and zoned paths. Do not double-apply when the whole-field
  hook is skipped.
- **Positive regression:** zoned `plant_field(cover_mix)` then zoned
  `terminate_crop`; assert `field.soil.nitrogenKgHa` rises by `42.6 kg/ha`
  weighted over the booked acres, `weedSeedbank × 0.85`, one `other_income`
  credit of `5,000 × acres`, and `fieldHistory` has one `cover_mix` row.
- **Negative regression:** repeat the same order; assert no second credit/N;
  a non-cover failed zone still routes through `abandonZone` and posts 0 credit.

### F2 — High: `plant_intercrop` `cover_mix` seam bypasses the cover clock and grants instant full biomass

- **File / symbol:** `src/farmbench/engine/intercropping.ts#plantIntercrop`,
  `#terminateIntercrop`, `#INTERCROP_PROFILES.cover_mix`;
  `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`.
- **Caller chain:** `plant_intercrop(companionId: 'cover_mix')` → `plantIntercrop`
  directly (no window, soil-temp, seedbed or GDD gate); `terminate_intercrop` →
  `terminateIntercrop` (30-day age only).
- **Persisted before → after:** `field.intercrop` set; `field.forageKgHa +=
  6178` immediately; `terminateIntercrop` adds flat `43 kg/ha` N and `0.6 ×
  6178 = 3,707 kg/ha` residue, sets `forageKgHa = 0`, writes no `fieldHistory`,
  posts no service credit, never touches `weedSeedbank`.
- **Ledger / NAV effect:** `4,600¢/ac` seed cost per field for full biomass +
  full N + residue; no field-year watermark; can be repeated after termination.
- **Fix:** for `companionId === 'cover_mix'`: (a) gate `plantIntercrop` on the
  catalog window (`withinPlantingWindow(crop, clock.day)`) and
  `soilTemperatureGate('cover_mix', field.soil.temperatureC)`, refusing outside
  with `ENABLING_TOOL_REQUIRED` → `plant_field`; (b) start `forageKgHa` at
  `0` (let `agronomy.ts` grow it from GDD) or at
  `coverMixBiomassKgHa` for the current day; (c) in `terminateIntercrop` scale N
  and residue by `biomassFraction = min(1, forageKgHa / COVER_MIX_FULL_BIOMASS_KG_HA)`
  and write `withFieldHistoryOncePerCropYear`; (d) reuse the shared
  `settleCoverMixTermination` helper (F1) so the interseed path can post the
  same once-per-field-year service credit and seedbank factor.
- **Positive regression:** `plant_intercrop(cover_mix)` on Oct 20 is refused
  (outside Sep 1–Oct 5) and on Sep 20 starts with biomass ≈ 0; a 30-day-old
  interseed banked N proportional to GDD; `get_intercrop_status` reports the
  same history/credit keys as the whole-field path.
- **Negative regression:** two `plant_intercrop`/`terminate_intercrop` cycles in
  one field-year cannot double-post the 5,000¢/ac credit or 2 × N.

### F3 — High: Grazing depletion is erased by the nightly biomass recompute

- **File / symbol:** `src/farmbench/engine/agronomy.ts` (biomass write:
  `forageKgHa = coverMixBiomassKgHa(coverStand)`); `intercropping.ts#grazeCoverCrop`.
- **Caller chain:** `graze_cover_crop` → `grazeCoverCrop` reduces `forageKgHa`
  and adds `feedReserveKg` (feed value at `NOMINAL_FEED_VALUE_CENTS_PER_KG`) for a
  `0.4¢/kg` labour debit; the next agronomy tick overwrites `forageKgHa` with
  the GDD ceiling.
- **Persisted before → after:** `forageKgHa` drops then is overwritten;
  `feedReserveKg` / `feedReserveValueCents` stay incremented.
- **Ledger / NAV effect:** up to `6,178 kg/ha × 30¢/kg` feed value per 21-day
  cadence, and the eventual N credit is not reduced.
- **Fix:** persist a grazing-consumed biomass accumulator (e.g.
  `field.coverGrazingPaddock.consumedKgHa` or a new field-level
  `coverBiomassRemainingKgHa`) and have the agronomy biomass write use
  `min(coverMixBiomassKgHa(stand), persistedRemaining)`; a grazed stand must
  regrow only via GDD (`restPaddockGrowth`), not reset to `stand` biomass.
- **Positive regression:** after `graze_cover_crop`, the next tick leaves
  `forageKgHa` at the residual (≥ 800 kg/ha), and the N credit at termination is
  reduced by the grazed fraction.
- **Negative regression:** below-floor graze still refused; after 21 days of
  rest regrowth is GDD-bounded.

### F4 — High: Cover mix is sellable as hay through the forage enterprise

- **File / symbol:** `src/farmbench/engine/forage.ts#FORAGE_CROPS.cover_mix`,
  `COVER_FORAGE_STANDS`, `baleForage`; `src/farmbench/tools/registry/markets.ts`
  `sell_forage`; `src/farmbench/tools/registry-work-order-forage.ts`.
- **Caller chain:** `manage_forage` (`mow_forage` → `rake_forage` → `bale_forage`)
  → `applyForageWorkOrderCompletion` → `baleForage` mints a `hay` lot →
  `sell_forage` pays cash.
- **Persisted before → after:** a hay inventory lot is minted from a
  `cover_mix` stand and sold; no `harvestToInventory` / `UNPRICED_CROP` guard runs.
- **Ledger / NAV effect:** cash inflow from an "unsellable by design" crop.
- **Fix:** refuse `baleForage` / `sell_forage` for a `cover_mix`-origin hay lot
  (e.g. guard `forageCutBlockReason` on `cropId === 'cover_mix'` with
  `enablingTool: 'terminate_crop'` / `graze_cover_crop`). Given the audit contract
  ("the only economics are `soilServiceCreditCents`"), do not treat hay as a
  legitimate outlet.
- **Positive regression:** `manage_forage` mow on a `cover_mix` stand is refused
  and no hay lot is minted; `sell_forage` on a cover-origin lot is refused.
- **Negative regression:** alfalfa hay baling and `sell_forage` remain unaffected.

### F11 — High: Service credit is flat and is paid on failed / zero-biomass stands

- **File / symbol:** `src/farmbench/engine/crop-operations.ts#applyCoverTermination`
  (service-credit block); `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`.
- **Caller chain:** `terminate_crop` → `applyCoverTermination`; `isCoverMix` only
  needs `field.cropStand.cropId === 'cover_mix'`; the credit amount is
  `5,000 × field.acres` regardless of `biomassFraction` (including a failed
  stand / `biomassKgHa = 0`).
- **Persisted before → after:** `ledger` + `finance.cashCents` rise by
  `5,000 × acres`; `serviceCreditPostedYearIndex` set; `fieldHistory` row written
  with `yieldPerAcre = round(38 × biomassFraction)` (often 0).
- **Ledger / NAV effect:** a zero-biomass or late-seeded stand still receives
  the full ecological service payment.
- **Fix:** scale the service credit by the same `biomassFraction` (e.g.
  `round(5000 × acres × biomassFraction)`), and require a minimum
  `biomassFraction` (or non-failed stage) before posting; return
  `data.serviceCreditCents` with the applied amount. Keep the once-per-field-year
  watermark.
- **Positive regression:** late-seeded 10%-biomass cover posts
  `500 × acres` (not `5,000 × acres`); failed stand posts `0`.
- **Negative regression:** healthy cover still posts the full `5,000 × acres`
  once and duplicate termination is blocked.

### F5 — Medium: Unterminated cover has no year-boundary carryover marker or rollover alert

- **File / symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`;
  `src/farmbench/engine/scheduler/carry-over.ts`.
- **Caller chain:** `advanceFieldCrop` writes `writeCarryOverFieldMarker` only for
  crops in the map; `cover_mix` is absent.
- **Persisted before → after:** at day 365 the stand persists but no
  no-yield carryover row is written; no rollover alert fires.
- **Fix:** add `cover_mix: 'unharvested_cover_mix'` to
  `UNHARVESTED_HISTORY_MARKERS` and surface a `carryOverFieldMarkers` flag; add a
  low/medium observation alert at rollover when a `cover_mix` stand persists.
- **Positive regression:** a stand left standing at day 365 produces a rollover
  marker/alert on day 1.
- **Negative regression:** a terminated cover writes no marker.

### F6 — Medium: Residue removal is unreachable and ignored for cover-mix N

- **File / symbol:** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (`residueFate` parameter), `#applyCoverTermination` (`residueCredit` only used
  for the weed factor), `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`.
- **Caller chain:** all live callers (`scheduler/index.ts`, `coop-system.ts`,
  `custom-job-market.ts`, `hire-contractor.ts`) omit the `residueFate` argument;
  no public tool exposes it. For `cover_mix`, `nitrogenKgHa` is computed from
  `biomassFraction`, not `residueCredit.nitrogenCreditKgHa`.
- **Persisted before → after:** nothing; `removed` cannot be selected.
- **Fix:** expose a public residue-fate option on `terminate_crop` (or a
  `remove_cover_residue` order) and thread it into `applyFieldOperationCompletion`
  → `applyCoverTermination`; use `residueFateCreditForBiomass` for both N and the
  weed factor on the `cover_mix` branch; for `removed`, set N credit 0 and
  seedbank factor 1.0.
- **Positive regression:** terminate with `remove` → soil N 0, weed seedbank
  unchanged, residue not returned; source shows the argument reaching
  `applyCoverTermination`.
- **Negative regression:** default return path unchanged (N scaled by biomass,
  seedbank × 0.85).

### F7 — Medium: Whole-field cover alert names `terminate_intercrop` (which refuses)

- **File / symbol:** `src/farmbench/engine/intercropping.ts#intercropAlerts`;
  `src/farmbench/tools/registry/intercropping.ts` `terminate_intercrop`.
- **Caller chain:** `intercropAlerts` fires for a whole-field `cover_mix` stand
  with `enablingTool: 'terminate_intercrop'`; `terminate_intercrop` returns
  `ENABLING_TOOL_REQUIRED` with `enablingTool: 'terminate_crop'` when no
  `field.intercrop` exists.
- **Fix:** when the alert is for a whole-field `cover_mix` stand
  (`field.intercrop === undefined`), set `enablingTool: 'terminate_crop'` and
  message "cover mix stand".
- **Positive regression:** the emitted alert names `terminate_crop`; calling it
  succeeds.
- **Negative regression:** an intercrop seam alert still names
  `terminate_intercrop`.

### F8 — Medium: Seed-set / termination timing has no consequence

- **File / symbol:** `src/farmbench/engine/crop-operations.ts#applyCoverTermination`
  (fixed `weedSeedbank × 0.85`), `src/farmbench/engine/agronomy.ts`
  (`advanceWeedSeedbank`), `observe-views.ts` (`seedSet` boolean only).
- **Caller chain:** termination factor 0.85 regardless of `biomassFraction` or
  `coverMixGddFraction`; `seedSet` is not consumed by any engine path.
- **Fix:** when terminating a stand whose GDD fraction ≥ 1 (seed set), apply a
  larger seedbank increase (e.g. skip the 0.85 suppression or add an escape
  increment) and disclose it in the `coverMix` readout; scale suppression by
  `biomassFraction`.
- **Positive regression:** late termination after `seedSet` leaves `weedSeedbank`
  higher than early termination.
- **Negative regression:** early termination at biomass stage still reduces the
  bank by 0.85.

### F9 — Medium: Live seedbank caller raises the bank under a standing cover

- **File / symbol:** `src/farmbench/engine/agronomy.ts` (`advanceWeedSeedbank`
  call: `escaped: stand exists && !weededRecently`, `coverCrop: true`) and
  `src/farmbench/engine/soil.ts#advanceWeedSeedbank`.
- **Caller chain:** 4 ticks/day with `days: 0.25`; net `+0.06 − 0.05 = +0.01/day`
  while the cover stands without weed control.
- **Fix:** for `cover_mix`, treat `escaped` as the real escape condition (failed
  or thin stand, or no stand), or let cover suppression exceed the default escape
  term when the stand is healthy.
- **Positive regression:** a healthy cover keeps the seedbank flat/falling; a
  failed stand raises it.
- **Negative regression:** a cash crop without weed control still raises the
  bank.

### F10 — Medium: Intercrop seam has no machine/operator/time binding

- **File / symbol:** `src/farmbench/engine/intercropping.ts#plantIntercrop`,
  `#terminateIntercrop`, `#grazeCoverCrop`.
- **Caller chain:** only `pay()` cash entries; no work order, no
  `machineId`/`operatorId`, no capacity hours, no trafficability check.
- **Fix:** create a `terminate_cover` work order for the seam (or charge crew
  hours), and require a machine/operator for `plant_intercrop` /
  `graze_cover_crop`.
- **Positive regression:** `terminate_intercrop` debits labour/equipment and
  appears in work-order/crew state.
- **Negative regression:** an under-resourced call is refused instead of free.

### F12 — Medium: `serviceCreditPostedYearIndex` is write-only; the watermark is the history key

- **File / symbol:** `src/farmbench/engine/state/field-state.ts` (field),
  `src/farmbench/engine/crop-operations.ts#applyCoverTermination`,
  `src/farmbench/tools/registry/observability.ts` (readout only).
- **Caller chain:** guard uses `hasHistoryRecordForCropYear`; the stamped
  `serviceCreditPostedYearIndex` is never read.
- **Fix:** make the watermark authoritative for the credit guard (and keep the
  history row for rotation), so a history row written by a non-credit path
  (e.g. zoned `priorCropHistory` merge) cannot suppress a legitimate credit.
- **Positive regression:** zoned termination (after F1 fix) + whole-field
  termination in one year posts the credit once; a history-only row does not
  block it.
- **Negative regression:** two real credit postings in one field-year are still
  blocked.

### F13 — Medium: `get_intercrop_status` hides whole-field cover stands

- **File / symbol:** `src/farmbench/tools/registry/intercropping.ts`
  `get_intercrop_status` (filters `field.intercrop !== undefined`).
- **Fix:** include fields with `field.cropStand?.cropId === 'cover_mix'` in the
  listing (or explicitly route them to `get_field_status.coverMix`).
- **Positive regression:** a planted whole-field cover appears in
  `get_intercrop_status` with biomass and termination eligibility.
- **Negative regression:** a field with neither intercrop nor cover is omitted.

### F14 — Low: `applyHarvestCompletion` has an unreachable cover-mix termination branch

- **File / symbol:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (`isCoverTermination` branch).
- **Caller chain:** the only public harvest path checks
  `crop.base_price === null` in `createHarvestWorkOrder` (returns
  `UNPRICED_CROP`) and `harvestZone` throws `UNSELLABLE_CROP`, so the branch is
  currently unreachable. If reached it would bank unscaled N without the service
  credit, history row or seedbank factor.
- **Fix:** remove the branch or route it to the shared
  `settleCoverMixTermination` helper so no bypass exists if a future harvest
  caller reaches it.
- **Positive regression:** no path can clear a cover_mix stand without the
  one-time credit/N/seedbank settlement (or the explicit termination path).
- **Negative regression:** normal cash-crop harvest is unchanged.

### F15 — Low: `zonedCoverTerminationNitrogenKgHa` is dead on the zoned path

- **File / symbol:** `src/farmbench/engine/crop-operations.ts#zonedCoverTerminationNitrogenKgHa`.
- **Caller chain:** only reachable via `applyCoverTermination` when
  `field.cropStand` is undefined and `zonedCredit > 0`; the zoned path skips
  `applyFieldOperationCompletion`, so the helper never runs for zoned covers.
- **Fix:** either delete it or use it in the F1 shared helper.
- **Positive regression:** zoned termination reports the same acre-weighted N
  as the helper; no duplicate accounting.
- **Negative regression:** whole-field path unaffected.

### F16 — Low: `LEGUME_N_CREDIT_LB_AC.cover_mix = 30` disagrees with the catalog's 38

- **File / symbol:** `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC`
  (`cover_mix: 30`); `src/farmbench/catalog/data/crops/cover_mix.json`
  (`nitrogen_credit_lb_ac: 38`).
- **Caller chain:** `crop-zone-commit.ts:868` and
  `crop-completion-harvest.ts:920` prefer `crop.nitrogen_credit_lb_ac` and fall
  back to the constant only when the catalog is absent.
- **Fix:** set the fallback to 38 (or delete the fallback) so a catalog-less run
  does not bank 30 lb/ac.
- **Positive regression:** catalog-less zoned termination uses 38 lb/ac.
- **Negative regression:** alflfa/soybean fallbacks unchanged.

### F17 — Low: `cover_mix` planting has no hard window enforcement (advisory only)

- **File / symbol:** `src/farmbench/tools/registry-work-order-planting.ts`
  (`outsideCatalogWindowWarning`), `src/farmbench/engine/timing-curves.ts`
  (`PLANTING_SLOPES.cover_mix`, `FINAL_PLANTING_DAYS.cover_mix = 278`).
- **Caller chain:** `plant_field` emits a warning but does not refuse; the stand
  is created with a lower `plantingFitness` and 0.7 void factor.
- **Assessment:** intentional for a null-price non-RMA crop (comment in
  `NON_RMA_FINAL_PLANTING_DAYS`); documented as advisory. Keep as Low/observation
  so an agent understands the timing consequence. No change recommended beyond
  ensuring the `coverMix` readout and warning are surfaced.
- **Positive regression:** on-time Sep 15 planting has `plantingFitness ≈ 1`;
  Oct 20 planting shows the warning and a materially lower fitness.
- **Negative regression:** a cash crop still obeys its own RMA final date.
