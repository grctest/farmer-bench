# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed runtime probes
(`probes/`) for `prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md`.

Evidence classes: `runtime-probed` unless noted; source references are current
`src/` symbols.

## Severity-ranked findings

### F-01 — [High] No cover or vermin-control state and no covering tool

- **Evidence:** `runtime-probed` (`probes/probe-exposure.seed1.out`,
  `probes/probe-profit.seed1.out`).
- **What happens:** `stagedOutdoor` is the only stage predicate
  (`src/farmbench/engine/market-system.ts:667`) and it is derived from
  `storageStructureId`. `grainNightShrinkLossBase`
  (`src/farmbench/engine/drying.ts:760–769`) always passes
  `OPEN_AIR_UNCOVERED_MULTIPLIER` (1.5) and `OPEN_AIR_VERMIN_MULTIPLIER` (1.4).
  There is no lot field, no stored state and no tool action to cover or control
  vermin: `coverOrVerminTools: []`, and a lot carrying `covered: true,
  binBaited: true` loses the same 26 bu / 10,000 bu as the plain staged lot.
  `manage_storage` has no `cover` action (actions: `estimate`, `prep_bin`,
  `enter_bin`, `dry`, `dry_batch`, `aerate`, `move`, `set_drying_temp`,
  `refuel_dryer`, `hold_flowers`, `protect_clamp`, `bait`, `bin_prep_status`,
  `clean_bin`, `assign_bin_observer`).
- **Impact:** The named staged-exposure hazard is a permanent, unmitigable
  multiplier; the "covered" half of the prompt is unreachable and the agent has
  no lever to trade cost against exposure. This is the remaining high-priority
  caveat from the prompt's post-remediation notes.
- **Fix:**
  - Add a persisted `stageState` on `InventoryLotState`
    (`src/farmbench/engine/state/storage-state.ts`):
    `{ covered?: boolean; verminControlled?: boolean; coveredDay?: number;
    verminDay?: number }` (or reuse the bin-prep pattern and add it to the
    existing `storageQuality` record so no new top-level key is needed).
  - Publish a priced action in `src/farmbench/tools/registry/storage.ts`
    (`manage_storage action=cover_grain` / `bait_pile`) with a cost constant in
    `drying.ts`/`storage-logistics.ts` and payload validation that the lot is
    unstored grain.
  - Read the state in `grainNightShrinkLossBase` and replace the hard-coded
    multipliers:
    `coverMultiplier = covered ? 1 : OPEN_AIR_UNCOVERED_MULTIPLIER`,
    `verminMultiplier = verminControlled ? 1 : OPEN_AIR_VERMIN_MULTIPLIER`.
  - Publish both flags and the resulting multipliers in
    `grainStorageRiskReadout` and the observation lot slice.

### F-02 — [High] One staged Night regrades a record-less lot to US No. 3 / feed

- **Evidence:** `runtime-probed` (`probes/probe-exposure.seed1.out`,
  `probes/probe-night-writer.seed1.out`, `probes/probe-profit.seed1.out`).
- **What happens:** `grainGradeAfterAging` (`src/farmbench/engine/markets.ts:1205`)
  steps `floor(cumulativeLossPct × 10 + nightlyShrinkShare × 1000)` down
  `GRAIN_AGE_LADDER` for any lot without a `storageQuality.storageLossPct`
  record. A 0.26% staged Night is `floor(2.6) = 2` steps: US No. 1 → US No. 3;
  a second Night goes to `feed`. A binned lot that goes through `store_grain`
  acquires the record and keeps US No. 1 (stored aging gives 60 days to US No.
  2, 40 days for storage-sensitive crops like corn).
- **Impact:** The regrade dominates the economics. In the 950 bu probe, one
  staged Night cut the sale ticket from 375,331c (binned US No. 1) to 329,810c
  (`feed`) — ~45,500c — while the physical loss was 2.6 bu (≈1,170c).
- **Fix:**
  - In `grainGradeAfterAging`, replace the nightly step with an absolute
    threshold (`nightlyShrinkShare >= 0.02` → one step) or route staged lots
    through the same cumulative `grainGradeAfterStorageDays` ladder.
  - Stamp a storage-quality/ageing record on harvest (or on the first stage
    Night) so record-less lots do not take a different ladder from binned lots.
  - Add a regression probe/test asserting a single 0.01–0.005 shrink share does
    not drop US No. 1 below US No. 2.

### F-03 — [High] Staged lots are hidden from the observation; `nextDaySpoilagePct` is wrong for every lot

- **Evidence:** `runtime-probed` (`probes/probe-orientation.seed1.out`).
- **What happens:** `buildStorageObservation`
  (`src/farmbench/engine/observe-views-slices.ts:307`) filters
  `storedLots` to lots with a `storageStructureId` (or produce), so freshly
  harvested (unstored) lots never appear in `Observation.storage.lots` — even
  with a `storageQuality` record. `grainStorageRiskReadout`
  (`src/farmbench/engine/drying.ts:1881`) computes `nextDaySpoilagePct` as
  `wetBinSpoilageBu(quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)`, so every
  lot — staged dry, staged wet or binned — reports 3%, while the real next-night
  loss is 0.26% (staged dry), 2.96% (wet) or 0.08% (prepped bin).
- **Impact:** An agent cannot see the staged lots it needs to move before the
  Night pass, and the one number it is given about upcoming loss is wrong by an
  order of magnitude for the dry staged case.
- **Fix:**
  - Include unstored grain/oilseed lots in `Observation.storage.lots` and mark
    `stagedOutdoor: true`; use the same `stagedOutdoor` predicate as
    `market-system.ts:667`.
  - Compute `nextDaySpoilagePct` by invoking the branch selection of
    `grainNightShrinkLoss` (including prep and storage-sensitive multipliers),
    not the flat 24 h wet-bin formula.
  - Add `stagedOutdoor`, `coverState`, `verminControlState` and
    `openAirLossNextNightBu` to `grainStorageRiskReadout`.

### F-04 — [Medium] A damp staged lot never pays the uncovered/vermin multipliers

- **Evidence:** `runtime-probed` (`probes/probe-exposure.seed1.out`,
  `probes/probe-wet-bin.seed1.out`).
- **What happens:** In `grainNightShrinkLossBase` (`drying.ts:748`) the
  `wetHoldingLimitHours !== undefined` branch is evaluated before
  `if (input.stagedOutdoor)` (`drying.ts:760`). A wet 10,000 bu lot staged
  outdoors loses 296 bu — exactly the same as the same lot inside a bin. The
  uncovered/vermin uplift (2.1×) is never applied to damp grain.
- **Impact:** The two hazards named by the prompt do not compose; uncovered
  damp grain is underpriced relative to covered damp grain, and the outdoor
  penalty disappears precisely when spoilage risk is highest.
- **Fix:** In `drying.ts`, choose the base rate by moisture state and the
  location multipliers independently:
  `loss = wetBinSpoilageBu(...) [+ openAirExposureLossBu(...)]` when staged;
  or move the `stagedOutdoor` test above the wet branch and make the wet-branch
  the base rate rather than an early return. Add a documented precedence rule
  in `machinery-labor#Machinery, labor, and stores`.

### F-05 — [Medium] Staged exposure is not weather-coupled

- **Evidence:** `runtime-probed` (`probes/probe-exposure.seed1.out`).
- **What happens:** `grainNightShrinkLoss` takes no weather input. Day 210
  (6.2 mm precipitation) and day 211 (0 mm) produced identical losses per lot
  (`rainEqualsDry: true`). The `weather.md#Daily weather` document promises
  that seeded weather drives agronomic risk, but no `weatherForStateRead` value
  reaches the storage path.
- **Impact:** A "fixed-seed rain night" is indistinguishable from a dry one; an
  agent cannot use the forecast to time staging or justify a cover action; the
  prompt's profit comparison cannot be made on weather.
- **Fix:** Thread `weatherForRunDay` / `weatherForStateRead` at the Night clock
  into `GrainNightShrinkInput` (e.g. `rainMm`), and scale the open-air
  `lossRatePerDay` with a bounded precipitation/humidity factor published as a
  constant. Add a probe asserting a rain Night costs strictly more than a dry
  one.

### F-06 — [Medium] Exposure state is derived, not persisted; multipliers are constants

- **Evidence:** `source-verified` + `runtime-probed`
  (`probes/probe-exposure.seed1.out`).
- **What happens:** `stagedOutdoor` is recomputed each Night from
  `lot.storageStructureId` and `structure.capacityUnit`
  (`market-system.ts:667–673`). No lot field records how many nights it has
  been staged, when it was harvested, or whether it was covered. The multipliers
  are the module constants at `drying.ts:579,581`.
- **Impact:** The posted loss cannot be explained from the lot record; a save
  loaded after the fact has no staging history; the readout cannot show
  "staged since day X".
- **Fix:** Add `stagedExposure: { sinceDay: number; nightsPriced: number;
  covered: boolean; verminControlled: boolean }` to the lot (or the existing
  storage-quality record) and stamp it at harvest and at `store_grain`; read it
  in `grainNightShrinkLossBase` and publish it in the readouts.

### F-07 — [Low] Night storage loss posting has no once-per-day key

- **Evidence:** `runtime-probed` (`probes/probe-night-writer.seed1.out`).
- **What happens:** `postMarketRealizedLoss` (`market-system.ts:163`) posts by
  memo only; re-running the Night pass on the output state with the same
  `day 210 night` clock produced a second `Market realized loss:storage: 0-210`
  entry and shrunk the lots a second time. Normal clock advance avoids it, and
  replay from the same input is deterministic.
- **Fix:** Add a `(yearIndex, day, category)` guard using `postOnceKeyedLedgerEntry`
  or a lot-stamped settled ordinal, and have the Night loop skip lots already
  settled for that ordinal.

### F-08 — [Low] Binning is free and optimality collapses; prep benefit rounds to zero at small lot sizes

- **Evidence:** `runtime-probed` (`probes/probe-profit.seed1.out`).
- **What happens:** `store_grain` (`storage.ts:2661`) posts no transport,
  labour or handling cost and is allowed in morning/afternoon/evening, so the
  dominant policy is "store on the harvest tick". `prep_bin` charges 2,500c,
  but at 950 bu the rounded prepped loss (`round(950 × 0.001 × 0.6 × 1.25) = 0`)
  wipes out the benefit; only at multi-thousand-bushel lots is prep visible.
- **Impact:** The staging decision has no real trade-off; the prep decision is a
  rounding artifact at typical small-lot sizes.
- **Fix:** Give `store_grain` a published handling/transport cost and a phase or
  labour gate, and carry fractional loss across Nights (or use a settlement
  window) so prep has a non-zero effect at 500–1,000 bu lots.

### F-09 — [Info] Grain carts are advisory; they never stage a physical lot

- **Evidence:** `source-verified`
  (`src/farmbench/engine/harvest-logistics.ts#assignGrainCart`).
- **What happens:** `manage_harvest action=cart` writes a `CartAssignment` with
  `costCents: 0` and never moves grain out of inventory. There is no cart lot
  that can hold grain overnight.
- **Fix:** If carts are meant to be a staging surface for this lens, mint a
  short-lived cart lot (or annotate the lot with `stagedInCart`) and feed the
  same exposure path.

### F-10 — [Info] `lat.md` does not document open-air staged exposure

- **Evidence:** `source-verified`: `grep -i "open.air|staged|uncovered|vermin"`
  across the non-test `lat.md` docs returns only unrelated "staged" hits
  (events, staging of advice, file staging). `crops#Yield and harvest` ends at
  `harvestToInventory`; `machinery-labor#Machinery, labor, and stores` documents
  bin prep (`BIN_PREP_MULTIPLIER_*`) but not the open-air multipliers or the
  wet-holding clock.
- **Fix:** Add a short paragraph to `lat.md/crops.md#Yield and harvest` (or
  `machinery-labor.md#Machinery, labor, and stores`) describing the staged path:
  what `stagedOutdoor` means, the 1.5/1.4 multipliers, the wet clock, the
  storage-sensitive ×1.25, and the absence of a cover tool until F-01 lands.

## Notes

- Prior report contents were fully replaced; this pass re-derives every finding
  from current source and the stored probes.
- No `src/`, tests, catalogs, configuration or `lat.md` files were modified
  during the original findings pass. The remediation below was implemented in
  the follow-up implementation pass.
- Every numerical claim above is reproducible by running the probe scripts in
  `probes/` with `bun`.

## Implementation status

Implemented and verified on 2026-12-30. Focused regression coverage lives in
`tests/unit/engine/open-air-staged-grain-readiness.test.ts`.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/state/storage-state.ts#StagedExposureState`; `src/farmbench/engine/drying.ts#lotIsStagedOutdoor`; `src/farmbench/tools/registry/storage.ts#manageStagedPile` (`cover_grain`, `bait_pile`) | 9-test staged-grain suite: cover/vermin state, pricing, and reduced Night loss pass |
| F-02 | High | Implemented and verified | `src/farmbench/engine/markets.ts#grainGradeAfterAging` | Staged-grain suite: `0.0026` nightly shrink keeps US No.1; `0.02` advances one step |
| F-03 | High | Implemented and verified | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`; `src/farmbench/engine/observe-views-slices.ts#grainStorageView`; `src/farmbench/tools/registry/observability.ts#getStorageStatus` | Staged-grain suite: readout uses branch-accurate loss, observation includes unstaged lot |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | Staged-grain suite: wet staged loss exceeds wet binned loss; wet hours priced = 24 |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts#openAirWeatherMultiplier`; `src/farmbench/engine/market-system.ts` Night weather threading | Staged-grain suite: rain/humidity Night loss strictly exceeds dry Night |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts#withStagedExposureAtHarvest`; `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/tools/registry/storage.ts#store_grain` | Staged-grain suite: persisted stage state, store clears it, cart annotates lot |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts#postMarketRealizedLoss`, `#lastNightStorageOrdinal` | Staged-grain suite: second same-clock Night leaves quantity and ledger posting count unchanged |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/storage-logistics.ts#grainStorageHandlingCostCents`; `src/farmbench/tools/registry/storage.ts#chargeGrainStore`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` (`lossCarryBu`) | Staged-grain suite: store_grain charges cash; two-Night prep loss stays below unprepped |
| F-09 | Info | Implemented and verified | `src/farmbench/engine/harvest-logistics.ts#assignGrainCart`; `src/farmbench/engine/crop-completion-harvest.ts#STAGING_SHORTFALL` | Staged-grain suite: cart assigns `inCart`; shortfall notice wired at harvest |
| F-10 | Info | Implemented and verified | `lat.md/crops.md#Open-air staged grain` | `lat.md` updated with staged path, multipliers, wet clock, weather and cover tools |

