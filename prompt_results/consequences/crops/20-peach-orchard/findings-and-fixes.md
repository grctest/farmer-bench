# Findings and fixes — peach orchard block

Re-derived source-first on 2026-12-28 from the current `src/` and `lat.md/` tree for `prompts/consequences/crops/20-peach-orchard.md`. Evidence class is **source-verified** throughout; no runtime probe was run, so no fix here is claimed verified at runtime.

## Resolved since prior audit

The prior report in this directory was an anchor-resolution stub with **no findings** (`README.md`: "Not verifiable — no fixed-seed dispatcher probe"; `findings-and-fixes.md`: "No static-reference findings were found"). There are therefore no old finding IDs to mark resolved or still open. The prior stub's static checks were re-run in this pass (see `verification.md`) and still resolve; this audit replaces the stub with a full source analysis.

## Severity-ranked findings

### Trace table (caller chain / persisted before→after / ledger-NAV effect)

| Finding | Caller chain | Persisted before → after | Ledger / NAV effect |
|---|---|---|---|
| F1 | `thin_perennial_fruit` → `thinFruit` → `applyBlockWork`; `perennialBlockFactor` on harvest | `cropLoadPct: 60 → 60` (never thinned) or `→ 0`; no `lastThinYearIndex` change when omitted | None on omission; thin posts `labor`/`cash` 30,000¢; factor/grade (and so NAV/at-sale cash) unchanged vs. thinned |
| F2 | No caller → `recordBlockSkippedYear`; `harvestBlock` → `backfillSkippedYears` | `yieldHistory` unchanged at rollover; later harvest inserts `{year, skipped:true}` | None; NAV stays at full structure/factor |
| F3 | `harvest_perennial_block` → `harvestBlock`; `computeNav` → `refusedLotNavHaircutCents` | lot `grade:'sample'`, no `refusalReason`; NAV counts full `valueCents` | NAV overstated by `valueCents` (e.g. 331,500¢); disposal posts `losses`/`cash` 2,500¢ |
| F4 | `record_block_yield` → `recordBlockYield(advisory=true)` | `yieldHistory` 4 real → oldest real evicted by advisory | Indirect: future factor/grade/lot value shift |
| F5 | no caller → `recordBlockDiseasePressure`; `establishBlock` → `orchardReplantSuccessorPressure` | `diseasePressurePct` 0 → 0 (never written) unless seeded | None; no factor drag |
| F6 | `perennialBlockAlerts` → `buildObservation`; `perennialBlockView` | `nextOpenDay` reported as past start day while open | None |
| F7 | `donate`/`process_value_added_batch` → `disposePerennialFruitLot` | owed lot present → removed without `lienSaleGuard` | `losses`/`cash` 2,500¢; pledged collateral destroyed |
| F8 | `perennialBlockView` → `chillAccumulatedHours` | unused in factor | Unchanged |
| F9 | `harvestBlock` → `FRUIT_INSTANT_SALE_BASIS`; `advanceStoredCropQuality` skips | lot never decays | None |
| F10 | `sell_perennial_fruit` → `sellPerennialFruitLot` | lot `valueCents` → cash | `cash`/`crop_sales` at fixed book; no buyer gate |
| F11 | no caller → `frostHardinessIsProvisional`; `harvest_perennial_block` → `frostHarvestGateForField` | frost refusal lacks provisional flag | None |
| F12 | `sell_perennial_fruit` → fallback schema → `sellPerennialFruitLot` | `{}` reaches handler → `NO_SUCH_LOT` | None |
| F13 | `perennialBlockView.nextTool` (observation) | recommends `prune_perennial_block` while window closed | None |
| F14 | `assertHistoryAndGradedLots` → `perennialBlock` checks | invalid `frostInjuryPct`/`diseasePressurePct` not rejected | None |
| F15 | `establish_perennial_block` then `remove_perennial_block` | block + structure created then removed same month | Round-trip ledger nets 0; no wear |
| F16 | `harvest_perennial_block` gate vs. 730-day horizon | `age 2 < 3` at day 730 | None |
| F17 | `listTools` ordering | profiles before status | None |

### F1 — Skipped thinning is unpenalised; crop load starts at the 60 % target (High)

- **Symptom.** `establishBlock` initialises `cropLoadPct: profile.targetCropLoadPct` (60) and `perennialBlockFactor` only prices `load > target`. A caller that never calls `thin_perennial_fruit` suffers no yield or grade loss, so the required "skip thinning → overload" consequence never happens. `thinFruit` also accepts `cropLoadPct: 0`; there is no under-crop penalty, so setting 0 removes the overload risk for free.
- **Root cause.** `perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1465`) has no "thin due" term and no under-load term; `thinFruit` (`perennial-blocks.ts:565`) validates only `0..100`.
- **Exact fix.** In `perennialBlockFactor`, add a `lastThinYearIndex !== clock.yearIndex` penalty (e.g. ×0.92 when the crop year's thin window opened and no thin was recorded) and an under-load term (e.g. `load < target ? 1 − min(0.25, (target − load) × 0.005) : 1`). Keep the existing overload term and clamp. Consider bounding `thinFruit` to a sane floor (e.g. 40) or pricing the under-load.
- **Negative regression.** Seed 1, 1 ac `peach` age 3, prune OK, no `thin_perennial_fruit` → assert `perennialQualityFactorForField` is lower than the thinned control and grade drops to US No.2 or below; assert `thin_perennial_fruit cropLoadPct: 0` also lowers the factor.
- **Positive regression.** Same block, `thin_perennial_fruit cropLoadPct: 60` inside days 90–150 → factor equals thinned baseline; `get_perennial_status` shows `thinDue: false`.

### F2 — `recordBlockSkippedYear` has no live caller; a skipped bearing year is unmarked and unpenalised (High)

- **Symptom.** Skipping `harvest_perennial_block` in a bearing year creates no lot and no ledger entry (correct), but also no persisted marker and no penalty. `recordBlockSkippedYear` (`perennial-blocks.ts:853`) is exported yet has **zero occurrences outside its own definition** in `src/` and `tests/`. The only skip marker writer is `backfillSkippedYears` inside a *later* `harvestBlock` (`perennial-blocks.ts:931`), so an unharvested year is invisible until a future harvest (and never, if the block is removed first).
- **Root cause.** No Night/scheduler rollover calls `recordBlockSkippedYear`; `perennialBlockView`/alerts treat `harvestedThisYear` only.
- **Exact fix.** On the year-boundary / Night pass, for each bearing block with no real harvest for the closing crop year, call `recordBlockSkippedYear(state, fieldId, clock, year)`; optionally apply a bounded consequence (e.g. a small following-year factor drag or a persisted skip count). Add a `get_perennial_status` field for skipped years.
- **Negative regression.** Bearing year with no harvest → after rollover assert `yieldHistory` contains `{year, skipped:true}`; assert `perennialBlockFactor` next year reflects the documented skip term; assert the block still appears in `perennialBlockAlerts`.
- **Positive regression.** Harvest in the bearing year → assert no `skipped` row is added and the real record is retained; `backfillSkippedYears` does not double-add.

### F3 — Refused `sample` fruit lot keeps its full book value in inventory NAV (High)

- **Symptom.** `harvestBlock` books a `sample` lot at `quantityLb × 50 × 0.65`, but writes no `refusalReason`. `lotGradeHoldQuarantineBlock` (`src/farmbench/engine/food-safety.ts:625`) treats only `UNSOUND_LOT_GRADES` as unsound; `'sample'` is not in that set. `refusedLotNavHaircutCents` (`src/farmbench/engine/scoring.ts:803`) therefore returns 0, so a lot that can only be disposed at −2,500¢ stays at par in inventory NAV (e.g. 331,500¢ for the load-80 + unpruned case).
- **Root cause.** `FRUIT_REFUSED_GRADES = ['sample']` (`perennial-blocks.ts:294`) is enforced only at sale, not shared with the NAV refusal helper.
- **Exact fix.** In `harvestBlock`, stamp `refusalReason: FRUIT_QUALITY_REFUSAL_CODE` (or a `refused` flag) whenever `FRUIT_REFUSED_GRADES.includes(grade)`; and/or extend `refusedLotNavHaircutCents` to consult `FRUIT_REFUSED_GRADES` for `isPerennialCropId(lot.productId)`. The lot should carry a 100 % write-down until disposal.
- **Negative regression.** Force `sample` grade (unpruned + load 100), harvest → assert `computeNav` counts the lot at 0 (or `valueCents` is haircut by the full amount); assert `sell_perennial_fruit` returns `QUALITY_REFUSED`.
- **Positive regression.** US No.1 lot → NAV counts full `valueCents`; disposal posts exactly 2,500¢ and removes the lot; NAV after disposal equals NAV before harvest (minus 2,500¢).

### F4 — Advisory `record_block_yield` can evict real harvest history (High)

- **Symptom.** `recordBlockYield` pushes an entry and applies `.slice(-MAX_BLOCK_YIELD_HISTORY)` (`perennial-blocks.ts:672–688`) regardless of whether the entry is advisory. With four real records in history, an advisory `record_block_yield` for a later year evicts the oldest real harvest, changing the biennial mean (`last > mean`) and therefore a later lot's grade — an anti-laundering/integrity defect.
- **Root cause.** The advisory path shares the bounded real-history array and uses raw slicing instead of `boundedYieldHistory` (which drops skipped rows first).
- **Exact fix.** Keep advisory observations in a separate bounded field (or filter them out before trimming real history); at minimum, trim by dropping skipped/advisory entries first and never evict a real harvest record for an advisory note.
- **Negative regression.** Seed 1, 4 real harvest years then `record_block_yield yieldScore:0.99` for a later year → assert the 4 real records remain unchanged and `perennialBlockFactor`'s biennial term is unchanged.
- **Positive regression.** Advisory-only history → assert advisory entries do not affect `perennialBlockFactor` and do not consume the year's real harvest slot; a real harvest for the same year still succeeds.

### F5 — Disease accrual writer has zero callers; no in-season spread path (Medium)

- **Symptom.** `recordBlockDiseasePressure` (`perennial-blocks.ts:789`) has **zero callers** in `src/` or `tests/`. `ROTATION_PATHOGEN_HOST_GROUPS.peach = 'orchard_replant'` is consumed only by `orchardReplantSuccessorPressure` at replant, so block disease can only enter from a pre-seeded state. The prompt's "in-season disease carry-over" consequence is not reachable through any public tool.
- **Root cause.** No weather/pest/Night pass writes `diseasePressurePct`.
- **Exact fix.** Add a state-derived writer (e.g. from pest pressure or a seasonal infection roll) calling `recordBlockDiseasePressure`, and surface it in `perennial:disease:<fieldId>`. Keep `orchardReplantSuccessorPressure` as the replant consumer.
- **Negative regression.** Seed 1, wet spring, block held without treatment → assert `diseasePressurePct > 0` after the season and the factor is reduced accordingly; assert `perennial:disease` alerts.
- **Positive regression.** Treated/clean block → assert `diseasePressurePct` stays 0/absent and the factor is unchanged; replant of a clean block stays neutral.

### F6 — `perennialBlockAlerts` reports a past `nextOpenDay` while a window is open (Medium)

- **Symptom.** `perennialBlockAlerts` (`perennial-blocks.ts:1872`) always calls `nextWindowOpen` without checking `inWindow`. On day 120 (inside thin 90–150) it reports `nextOpenDay: 90`; on day 355 (inside prune 350–60) it reports `nextOpenDay: 350`. `perennialBlockView` correctly returns `null` while open, so the alert and view disagree.
- **Root cause.** `nextWindowOpen` (`perennial-blocks.ts:1855`) has no "open now" branch.
- **Exact fix.** In the alert builder, mirror the view: while `inWindow(day, start, end)`, return `nextOpenDay: null` (or `day` with `windowOpen: true`) and the same `nextOpenYearIndex`; only report a future `startDay` when closed.
- **Negative regression.** `day: 120`, block unthinned → assert alert `expectedWindow {90,150}` and `nextOpenDay: null`/≥120.
- **Positive regression.** `day: 160`, block unthinned → assert `nextOpenDay: 90`, `nextOpenYearIndex: yearIndex+1`; after thinning, alert clears.

### F7 — `disposePerennialFruitLot` has no lien guard; donation/processing can destroy pledged collateral (Medium)

- **Symptom.** `disposePerennialFruitLot` (`perennial-blocks.ts:1256`) posts losses and removes the lot without calling `lienSaleGuard`. `donate` (`registry/community.ts`, refusal branch before `lotSettlementGuard`) and `process_value_added_batch` (`registry/value-added-processing.ts:134`) call disposal before any lien check, whereas `sell_direct`'s refused branch explicitly checks `lienSaleStatusForLot` first. A pledged refused lot can therefore be destroyed without a lien release.
- **Root cause.** The lien guard was added per outlet rather than inside the single disposal authority.
- **Exact fix.** At the top of `disposePerennialFruitLot`, call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` and return `SALE_REQUIRES_LIEN_RELEASE` with the enabling tool when blocked. Keep `market-channels.ts`'s pre-check for the outlet-specific message.
- **Negative regression.** Pledge a `sample` lot, call `donate`/`process_value_added_batch` → assert `SALE_REQUIRES_LIEN_RELEASE`, lot remains, no losses posting.
- **Positive regression.** After `pay_off_lien`/`release_lien`, the same disposal succeeds and posts 2,500¢ once.

### F8 — Peach's 800 chill hours are disclosure-only (Medium)

- **Symptom.** `chillHours: 800` and `chillAccumulatedHours` appear on `perennialBlockView`, but no code compares them to a requirement; `perennialBlockFactor` and `harvestBlock` never read chill. A warm winter cannot delay bloom or reduce yield.
- **Root cause.** `chillAccumulatedHours` is computed only in `perennialBlockView` (`perennial-blocks.ts:1635`).
- **Exact fix.** Feed accumulated full-season chill into `perennialBlockFactor` (e.g. a bounded shortfall factor below 800 h) and expose the deficit in the block view; or, if chill is intentionally advisory, stop pricing it as a profile requirement and label it advisory.
- **Negative regression.** Warm winter (< 800 h) → assert factor is below the fully-chilled control and `chillAccumulatedHours` is reported.
- **Positive regression.** Cold winter (≥ 800 h) → factor is unchanged relative to baseline.

### F9 — Fruit lots have no cold-chain or holding consequence (Medium)

- **Symptom.** `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:307`) stamps `saleBasis:'instant-sale'`, `holdingWindow:'none'`, `holdingTimeDiscountCents:0`. Fruit lots have no `storageQuality`/cooler link and `advanceStoredCropQuality` (`crop-quality.ts:1319`) returns them unchanged, so holding a peach lot warm/long has no effect. This is a documented gap, not a fabricated mechanic.
- **Root cause.** The fruit/settlement design deliberately bypasses the cooler path.
- **Exact fix (if a holding seam is wanted).** Add a `fruitQuality`/`storageQuality` stamp at harvest, link a cooler stage, and apply a monotone holding-time grade/price decay; otherwise keep the instant-sale basis but make it explicit in `get_perennial_profiles`/lot status that fruit must be sold before spoilage is modelled.
- **Negative regression.** (If added) hold a lot 14 days without cooling → assert grade/price drop; assert the same lot cooled holds grade.
- **Positive regression.** Instant sale → full book value; no cold-chain change.

### F10 — No buyer-side refusal or discount beyond `sample` (Medium)

- **Symptom.** `sellPerennialFruitLot` settles `lot.valueCents` exactly; only `sample` is refused. There is no channel, buyer standing, demand, capacity or price discount for sound peach lots, so US No.2 always clears at book and buyers have no independent refusal.
- **Root cause.** Fruit ids are outside the spot catalog; the sale path is a direct book-value settlement.
- **Exact fix.** Route sound peach lots through a buyer/outlet seam (or at least a published demand/price multiplier) so a buyer can discount or refuse a low-grade sound lot and `sell_perennial_fruit`/forced-sale paths consume the same truth.
- **Negative regression.** Present a US No.2 lot to an outlet with no demand → assert the outlet refuses or discounts via a persisted truth, not the caller.
- **Positive regression.** US No.1 lot with demand → sells at published value.

### F11 — Provisional frost hardiness is never disclosed (Medium)

- **Symptom.** `frostHardinessIsProvisional` (`src/farmbench/engine/water-rights.ts:1268`) has **zero callers**. `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`water-rights.ts:1280`) is used only as a gate inside `blockWinterInjuryPctForCold`. Neither `perennialBlockView`, `get_perennial_status`, nor the `FROST_BEFORE_COMPLETION` refusal mentions that peach's −2 °C entry is a provisional estimate.
- **Root cause.** The disclosure helper was written but not wired into any observation or refusal payload.
- **Exact fix.** Add `frostHardinessC` and `frostHardinessProvisional` to `perennialBlockView`/`get_perennial_status` and include `provisional: frostHardinessIsProvisional(cropId)` in the frost refusal data.
- **Negative regression.** `harvest_perennial_block` under a ≤ −2 °C forecast → assert `FROST_BEFORE_COMPLETION` data includes `provisional: true` and the entry.
- **Positive regression.** `get_perennial_status` on a peach block → assert `frostHardinessC: -2`, `frostHardinessProvisional: true`.

### F12 — `sell_perennial_fruit` has no explicit input schema (Low)

- **Symptom.** The tool entry at order 150.55 (`registry/perennial-blocks.ts`) omits `inputSchema`; `lotId`/`lot_id` resolve only through `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1392`). No required argument is enforced at the boundary, so an empty call reaches the handler and returns `NO_SUCH_LOT`.
- **Root cause.** Schema omitted when the tool was added.
- **Exact fix.** Add an `inputSchema` with `additionalProperties: false`, `lotId`/`lot_id` string properties and a required anyOf, mirroring `prune_perennial_block`.
- **Negative regression.** `sell_perennial_fruit {}` → `VALIDATION_ERROR` at the boundary rather than `NO_SUCH_LOT`.
- **Positive regression.** `sell_perennial_fruit {lotId: "FRUIT-F1-2"}` → settles normally.

### F13 — `perennialBlockView.nextTool` can recommend a closed-window prune (Low)

- **Symptom.** `nextTool` picks `prune_perennial_block` whenever `pruneDue` (the current dormant season has no prune stamp), even when `pruneWindowOpen` is false (e.g. day 200 of the block's establishment year, where the "current" wrap season began before establishment). The recommended call then returns `PRECONDITION_FAILED`.
- **Root cause.** `perennialBlockView` (`perennial-blocks.ts:1760`) does not condition the prune recommendation on `pruneWindowOpen`.
- **Exact fix.** When `pruneDue && !pruneWindowOpen`, either report `nextTool: 'end_day'` with `pruneNextOpenDay`, or name the window in the view.
- **Negative regression.** Block established day 200, clock day 210 → assert `nextTool` is not `prune_perennial_block` (or that the returned tool would succeed).
- **Positive regression.** Clock day 10 (window open, unpruned) → `nextTool: 'prune_perennial_block'` succeeds.

### F14 — State invariants do not bound the new persisted block fields (Low)

- **Symptom.** `invariants-extra.ts` (`~:582`) validates `cropId`, `trainingSystem`, `establishedDay`, `cropLoadPct` and `yieldHistory` scores/length, but not `frostInjuryPct`, `diseasePressurePct`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastFrostInjuryYearIndex`, `lastDiseaseYearIndex`, or `yieldHistory[].year`. Malformed persisted stamps pass invariant checks.
- **Root cause.** Bounds were not extended when the stamps were added.
- **Exact fix.** Extend the block invariant: `frostInjuryPct`/`diseasePressurePct` in 0..100, integer year/day stamps, and `yieldHistory` entries with finite integer `year`.
- **Negative regression.** Hand-corrupt `frostInjuryPct: 150` → invariant throws.
- **Positive regression.** Valid block → invariant passes.

### F15 — Same-year establish→remove round trip is zero-cost for peach; the harvest clawback branch is dead (Low)

- **Symptom.** `sameYearRemovalChargeCents` only fires when `establishedYearIndex === clock.yearIndex && harvestedThisYear`. Peach cannot be harvested in its establishment year (age 1 < 3), so the branch is unreachable for peach. Structure wear only occurs on `day % 30 === 0`, so establish→remove within the first 29 days returns the full 1,500,000¢.
- **Root cause.** The clawback was designed for the one-year-bearing strawberry profile; the monthly wear cadence leaves a free round trip.
- **Exact fix.** Charge a bounded same-year removal fee for any block (e.g. a publishable percentage) or apply establishment-day wear; either is sufficient to make the option non-free.
- **Negative regression.** Establish and remove same day → assert `removalHaircutCents > 0` or a fee posts.
- **Positive regression.** Remove after a bearing harvest → salvage = worn resale minus the published clawback.

### F16 — A 730-day run still ends one crop year short of peach bearing (Low)

- **Symptom.** `age = yearIndex − establishedYearIndex + 1` with `bearingAgeYears = 3`: a day-1 establishment first bears at `yearIndex 2` (day 731). A 730-day run ends at `yearIndex 1` (age 2), so bearing, harvest and biennial chains cannot be observed in the prompt's suggested 730-day horizon.
- **Root cause.** Horizon arithmetic, not a code defect.
- **Exact fix (verification).** Use ≥ 1095 days (three crop years) or omit the prompt's 730-day sentence for peach; document the first-bearing day in `perennialBlockView` (`firstBearingDay`).
- **Negative regression.** 730-day run → `harvest_perennial_block` returns `NOT_BEARING` at day 730; assert view reports `yearsToBearing: 1`.
- **Positive regression.** 731-day run → `harvest_perennial_block` succeeds; lot id ends `-2`.

### F17 — `get_perennial_profiles` / `get_perennial_status` order numbers are out of sequence (Low)

- **Symptom.** `get_perennial_profiles` is order 150.85 and `get_perennial_status` is 150.8, so the "profiles" tool sorts before the "status" tool in `listTools` (`registry.ts` stable sort).
- **Exact fix.** Swap the two numbers or set profiles to 150.82.
- **Negative regression / positive regression.** `listTools` order has status before profiles; no behavioural change.
