# Findings and fixes — apple orchard block

Ranked by severity. Run identity: seed `1`, `standard`, observability `full`, livestock detail
`herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon
(730 for year-boundary claims; bearing claims source-derived beyond 730). Evidence class is
**source-verified** for every finding; no runtime probe, test, lint, typecheck, `lat check` or
provider was run.

Severity scale: **Critical** = a live path mints unbacked value or bypasses a core safety gate
with no guard; **High** = a persisted consequence fails on a live path or the entity is unusable
in the default scenario; **Medium** = a documented consequence is missing or only partially
implemented; **Low** = observation, schema or validation gap.

Severity counts: **Critical 0 · High 2 · Medium 10 · Low 6.**

## Resolved since prior audit

The prior report in this folder is the 2026-12-28 `18-apple-orchard` deliverable (its findings
were C1–C15). Source was last changed 2026-12-27, so no prior finding was resolved by a newer
change; every row below is re-checked against current source:

| Old finding | Current status | Implementing symbol / evidence |
|---|---|---|
| C1 post-harvest relabels a refused fruit lot and `sell_perennial_fruit` settles it | **Still open** → C1 | `postharvest.ts#processHarvestLot` still has no perennial check; `isFruitInstantSaleBasis(undefined)` returns true |
| C2 apple establishment unaffordable on the opening field; no partial-acre path | **Still open** → C2 | `establishBlock` uses whole-field acres; `establish_perennial_block` has no acreage argument |
| C3 winter injury first-night-wins / calendar-year lock | **Partially resolved** (seasonal hardiness `frostHardinessForRunDay` + `DORMANT_WOOD_HARDINESS_C` live); first-night and calendar-year lock remain → C3 | `blockWinterInjuryPctForCold` gates on `lastFrostInjuryYearIndex === yearIndex`; `recordBlockWinterInjury` overwrites |
| C4 bearing gate counts the establishment year as a full year | **Still open** → C4 | `harvestBlock`: `age = yearIndex − establishedYearIndex + 1` |
| C5 run horizon hardcoded to 1 year | **Still open** → C5 | `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(365 / 365) = 1` |
| C6 skipped harvest has no live marker at rollover | **Still open** → C6 | `recordBlockSkippedYear` has no caller; only `backfillSkippedYears` inside a later harvest |
| C7 block disease pressure has no live writer | **Still open** → C7 | `recordBlockDiseasePressure` has no caller; `orchardReplantSuccessorPressure` sees 0 |
| C8 skipping thin has no consequence; 0.25 overload cap unreachable | **Still open** → C8 | `cropLoadPct` starts at 65; only `thinFruit` writes it; load 100 gives 0.175 |
| C9 900 chill hours have no consumer | **Still open** → C9 | `chillHours` only displayed in `perennialBlockView` |
| C10 refused fruit lots carried at NAV book value | **Still open** → C10 | `UNSOUND_LOT_GRADES` has no `'sample'`; `refusedLotNavHaircutCents` skips it |
| C11 advisory yield row can evict a real harvest entry | **Still open** → C11 | `recordBlockYield` uses `slice(-4)` without preferring real rows |
| C12 no cold chain or holding-time consequence on fruit lots | **Still open** → C12 | `FRUIT_INSTANT_SALE_BASIS`; no cooler or `flowerQuality` seam |
| C13 `sell_perennial_fruit` has no hand-written schema or required lot arg | **Still open** → C13 | No `REQUIRED_TOOL_ARGS` entry; `docs/reference/tools/field-work-21.json` has no `required` and only `lot_id` |
| C14 observation gaps (status returns a count, view omits history, sell lien refusal omits enabling tool) | **Still open** → C14 | `get_perennial_status` returns `alerts.length`; `perennialBlockView` has no `yieldHistory`; sale returns `{lotId}` |
| C15 field-level perennial markers not invariant-validated | **Still open** → C15 | no invariant reads `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex` |

Historical `prompt_results/consequences/crops/apple-orchard/` leads re-checked and **resolved**
since that audit:

| Historical finding | Resolution / implementing symbol |
|---|---|
| F13 lien guard on secondary outlets/resale | Partially resolved: `postharvest.ts#processHarvestLot` and `processValueAddedBatch` now check `lienSaleStatusForLot`; community donation calls `lotSettlementGuard` after the refused-lot shortcut (see C16 for the remaining gap) |
| F14 perennial frost harvest gate had no caller | Resolved: `harvest_perennial_block` calls `frostHarvestGateForField` before `harvestBlock` (`tools/registry/perennial-blocks.ts`, ~408) |
| F3 seasonal hardiness fixed | Resolved: `weather.ts#frostHardinessForRunDay` + `DORMANT_WOOD_HARDINESS_C` scope the bloom row to spring |
| `nextOpenDay` / `nextOpenYearIndex` wrong | Resolved: `perennial-blocks.ts#nextWindowOpen` derives the next opening/year |

---

## C1 (High) — A post-harvest line relabels a refused apple lot and `sell_perennial_fruit` settles it

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` and
  `#postharvestProduceGrade`; `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`,
  `#isFruitInstantSaleBasis`; `#FRUIT_REFUSED_GRADES`.
- **Caller chain:** `harvest_perennial_block` → `sample` lot → `process_harvest_lot` on a
  `wash_pack` (or `grader_sizer`/`hydro_cooler`) line → `processHarvestLot` mints
  `FRUIT-…-GRADED` with `grade` from the line (`A`) and value × `(1 + valuePremiumPct/100)` →
  `sell_perennial_fruit {lotId: 'FRUIT-…-GRADED'}` → `sellPerennialFruitLot`.
- **Why it bypasses:** `lotQuantityKg('lb','apple',qty)` accepts pounds; a fruit lot has no
  `storageQuality`, so `postharvestProduceGrade` returns `lineGrade`; the graded lot has no
  `fruitSaleBasis`, and `isFruitInstantSaleBasis` treats `undefined` as legacy instant-sale.
  `'A'` is not in `FRUIT_REFUSED_GRADES`, so the sale posts `lot.valueCents` including the
  premium.
- **Persisted before/after:** before `FRUIT-<fieldId>-<year>` `{grade:'sample', valueCents:
  round(qty×45×0.65)}`; after, raw lot consumed/reduced, a new graded lot `{grade:'A',
  valueCents: ×1+premium}` and an `inventory`/`other_income` premium posting.
- **Ledger/NAV effect:** premium raises inventory and `other_income`; the sale raises cash by the
  relabelled amount; the `sample` refusal truth is destroyed.
- **Severity:** High. A persisted refusal is bypassed on a live path.
- **Evidence class:** source-verified.
- **Exact fix:** in `processHarvestLot` after the lot lookup, reject perennial fruit:
  `if (isPerennialCropId(lot.productId)) return { ok: false, code: FRUIT_INSTANT_SALE_ONLY_CODE };`
  In `sellPerennialFruitLot`, require a stamped `fruitSaleBasis` for any lot minted by this run
  (do not treat `undefined` as an instant sale) and reject `isGradedLotId(lot.id)` with
  `FRUIT_INSTANT_SALE_ONLY_CODE`; also run `gradedLotSaleGate`/`lotGradeHoldQuarantineBlock`.
- **Positive regression:** bearing apple block → harvest a `sample` lot → `process_harvest_lot`
  returns `INSTANT_SALE_ONLY`, inventory/ledger unchanged; `sell_perennial_fruit` still returns
  `QUALITY_REFUSED`; only paid disposal (2,500¢) clears it.
- **Negative regression:** a catalog produce lot (e.g. pumpkin) still processes on the same line
  with its existing grade and premium; a `US No. 1` apple lot still sells once at `lot.valueCents`.

## C2 (High) — Apple establishment is unaffordable on the only opening field and there is no partial-acre path

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (cash check) and
  `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (schema has no
  acreage argument); `perennialBlockValueCents` uses `field.acres`.
- **Caller chain:** `establish_perennial_block {fieldId:'F-001', cropId:'apple',
  trainingSystem:'open_center'}` → `costCents = 40 × 1,800,000 = 72,000,000¢` against
  `state.finance.cashCents = 10,000,000¢` → `INSUFFICIENT_FUNDS`.
- **Persisted before/after:** none; the refusal returns the original state.
- **Ledger/NAV effect:** none on refusal. If established it would post `equipment +72,000,000`,
  `cash −72,000,000` and `PERENNIAL-F-001`.
- **Severity:** High. The apple entity cannot be established in the default scenario.
- **Evidence class:** source-verified.
- **Exact fix:** add a bounded `areaAcres`/`acres` argument (0 < value ≤ field.acres) to
  `establish_perennial_block`, thread it through `establishBlock`/`perennialBlockValueCents`/
  structure capacity/care cost/harvest quantity, or seed a smaller opening field.
- **Positive regression:** `areaAcres: 4` on F-001 costs 7,200,000¢, cash 2,800,000¢, structure
  capacity 4 ac, care and harvest scale to 4 ac.
- **Negative regression:** omitting `areaAcres` keeps the whole-field 72,000,000¢ price and still
  returns `INSUFFICIENT_FUNDS`; `areaAcres > field.acres` is rejected.

## C3 (Medium) — Winter injury keeps the first qualifying night of the calendar year; the lock is calendar-year, not season-scoped

- **Where:** `src/farmbench/engine/perennial-blocks.ts#blockWinterInjuryPctForCold`
  (`lastFrostInjuryYearIndex === clock.yearIndex` guard), `#recordBlockWinterInjury` (overwrite),
  `#pruneBlock` (sets `lastFrostInjuryYearIndex = clock.yearIndex`).
- **Caller chain:** Night `agronomy.ts` → `winterInjuryStampedField` → `blockWinterInjuryPctForCold`
  → `recordBlockWinterInjury`.
- **Why it survives:** the seasonal hardiness fix is real (`frostHardinessForRunDay` + dormant-wood
  −15 °C), but the first qualifying cold night sets the stamp and later stronger nights in the same
  calendar year are ignored; and a wrap-dormancy prune (e.g. day 355) sets a calendar-year marker
  so a subsequent-year cold night (day 5) can re-stamp while the once-per-season prune guard still
  blocks recovery until day 350.
- **Persisted before/after:** `frostInjuryPct` absent → first cold value; later stronger nights
  no-op.
- **Ledger/NAV effect:** the stamp multiplies `perennialBlockFactor` by
  `1 − min(0.5, pct/100)`; up to 50% lower lot quantity/value; no ledger posting on the stamp.
- **Severity:** Medium (bounded; a paid prune after the window is a reachable recovery).
- **Evidence class:** source-verified.
- **Exact fix:** (1) keep the strongest stamp: `frostInjuryPct = Math.max(existing, newInjury)`;
  (2) key suppression to the dormant season via `careSeasonStartYear(day, dormantStartDay,
  dormantEndDay, yearIndex)` instead of the calendar year; (3) have `pruneBlock` stamp the season
  id rather than the calendar year.
- **Positive regression:** a −10 °C night then a −3 °C night yields `frostInjuryPct = 100`; a prune
  on day 355 followed by a −6 °C night on day 5 does not re-stamp.
- **Negative regression:** a genuine spring bloom frost still stamps the bounded provisional
  injury and a paid prune clears it once with one labour posting.

## C4 (Medium) — The bearing gate counts the establishment year as a full year

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock`:
  `age = clock.yearIndex − block.establishedYearIndex + 1`; mirrored in `perennialBlockView` and
  `perennialPaybackAlerts`.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` → `age < profile.bearingAgeYears`.
- **Persisted before/after:** `establishedYearIndex`/`establishedDay` persist; nothing changes at
  the gate.
- **Ledger/NAV effect:** a block established on day 365 of year 0 is harvestable on day 1 of year 3
  (~731 days later), not four seasons later.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** gate on elapsed days:
  `elapsed = (clock.yearIndex − establishedYearIndex) * 365 + clock.day − establishedDay;
  if (elapsed < profile.bearingAgeYears * 365) return NOT_BEARING`, and mirror in the view.
- **Positive regression:** establish day 365 year 0 → harvest day 1 year 3 is `NOT_BEARING`; the
  first allowed day is 1,460 days after establishment.
- **Negative regression:** establish day 1 year 0 → harvest day 1 year 3 is still allowed.

## C5 (Medium) — The published run horizon is the constant 1 year, ignoring the configured attempt horizon

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS` (line 109),
  used in `perennialBlockView`, `perennialPaybackAlerts` and `get_perennial_status`.
- **Caller chain:** `get_perennial_status` / `perennialBlockView` / `perennialPaybackAlerts` read
  the constant; the session horizon is never threaded in.
- **Persisted before/after:** none (readout).
- **Ledger/NAV effect:** none, but a 730- or 1,095-day run still reports `horizonYears: 1` and
  `bearsWithinHorizon: false`.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** thread `horizonDays`/`horizonYears` from run config into `perennialBlockView`,
  `perennialPaybackAlerts` and `get_perennial_status`, defaulting to 1 for legacy callers.
- **Positive regression:** a 1,095-day run reports `horizonYears: 3` and
  `bearsWithinHorizon: true`.
- **Negative regression:** the default 365-day run still reports `horizonYears: 1`.

## C6 (Medium) — A skipped harvest leaves no persisted marker at the year boundary

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (no caller);
  `#backfillSkippedYears` is only invoked inside a later `harvestBlock`.
- **Caller chain:** a bearing year passes with no `harvest_perennial_block`; nothing writes at
  rollover, so no `{year, skipped:true}` exists until a future harvest backfills it.
- **Persisted before/after:** no marker before; after a later harvest, skipped entries appear
  (trimmed first by `boundedYieldHistory`).
- **Ledger/NAV effect:** none; the block remains a full NAV asset with no carry cost.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** call `recordBlockSkippedYear` from a live year-boundary/Night hook for bearing
  blocks with no real harvest record, keeping skipped rows out of the biennial mean.
- **Positive regression:** a bearing block with no harvest has a skipped entry for the year by
  day 1 of the next crop year; the biennial mean ignores it.
- **Negative regression:** a harvested year has no skipped entry and a second call is idempotent.

## C7 (Medium) — Block disease has no live writer, so replant spread is always neutral

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (no caller);
  `#orchardReplantSuccessorPressure` and `#removeBlock` read `diseasePressurePct`, which is 0
  unless seeded.
- **Caller chain:** `remove_perennial_block` → `removeBlock` → `fieldHistory` entry with
  `diseasePressurePct: 0` → successor `establish_perennial_block` →
  `orchardReplantSuccessorPressure` → `rotationPathogenPressure` (apple is in the
  `orchard_replant` host group) → scaled by 0 → 0.
- **Persisted before/after:** disease pressure is only ever absent/0; the successor block never
  receives a disease stamp.
- **Ledger/NAV effect:** none; `perennialBlockHealthFactor` stays 1.
- **Severity:** Medium (documented consequence is not implemented).
- **Evidence class:** source-verified.
- **Exact fix:** add a live writer for `recordBlockDiseasePressure` (e.g. a Night stand-health pass
  or scouting tool keyed to weather/host history); keep `orchardReplantSuccessorPressure` as the
  only replant-spread consumer; do not invent in-season neighbour spread.
- **Positive regression:** persist 40% disease on a block, remove it, and the successor replant
  receives `round(0.62 × 0.40 × 100) = 25%`; health factor `0.85 + 0.75×0.15 = 0.9625`.
- **Negative regression:** a clean block records 0 and the successor is exactly neutral.

## C8 (Medium) — Skipping thin has no consequence; the 0.25 overload cap is unreachable for apple

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` writes
  `cropLoadPct: 65`; only `#thinFruit` writes it; `#perennialBlockFactor` computes
  `1 − min(0.25, (load − 65) × 0.005)`.
- **Caller chain:** `thin_perennial_fruit` is the only writer; `cropLoadPct` never rises naturally,
  so skipping the annual thin leaves 65 and applies no penalty; the legal maximum 100 gives
  `1 − 0.175 = 0.825`, never the 0.25 cap.
- **Persisted before/after:** 65 → 100 (overload) → 65 (recovery).
- **Ledger/NAV effect:** thin costs 32,000¢/ac; skipping posts nothing and loses nothing unless the
  agent deliberately overloads.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** derive a natural seasonal crop load from weather/chill/year (bounded 0–100) at
  green-tip or rollover so an un-thinned block can exceed 65 and be penalised, or raise the legal
  load ceiling so the 0.25 cap is reachable.
- **Positive regression:** an un-thinned bearing year raises load above 65 and reduces the factor;
  thinning to 65 restores it.
- **Negative regression:** an already-thinned season's second thin is refused and does not re-charge.

## C9 (Medium) — The 900 chill-hour requirement has no consumer

- **Where:** `PERENNIAL_PROFILES.apple.chillHours = 900`; `perennialBlockView` computes
  `chillAccumulatedHours` (from `nightChillHoursForSoilTemp`), but nothing multiplies or gates it.
- **Caller chain:** `perennialBlockView` only; `perennialBlockFactor` and `harvestBlock` never read
  `chillHours`.
- **Persisted before/after:** none (display only).
- **Ledger/NAV effect:** none; a low-chill year produces the same factor as a full-chill year.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** apply a bounded chill-adequacy term in `perennialBlockFactor` from the accumulated
  hours vs `profile.chillHours` (neutral 1 when adequate, documented shortfall multiplier).
- **Positive regression:** a fully chilled dormant season leaves the factor unchanged; a severe
  shortfall reduces it within the clamp.
- **Negative regression:** the existing display fields remain unchanged.

## C10 (Medium) — A refused `sample` fruit lot is carried in NAV at book value

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES = ['sample']`;
  `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` →
  `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` → `UNSOUND_LOT_GRADES`.
- **Caller chain:** `harvestBlock` produces a `sample` lot; `sell_perennial_fruit` returns
  `QUALITY_REFUSED`; NAV still includes the lot at `lot.valueCents` because `'sample'` is not in
  `UNSOUND_LOT_GRADES` and the lot carries no `refusalReason`.
- **Persisted before/after:** the lot persists at full book value until disposal.
- **Ledger/NAV effect:** overstates inventory NAV by the refused lot's value.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** treat a lot whose grade is in `FRUIT_REFUSED_GRADES` as refused in
  `refusedLotNavHaircutCents` (e.g. add `FRUIT_REFUSED_GRADES` to the refused predicate), without
  touching the produce grade vocabulary.
- **Positive regression:** a `sample` apple lot contributes a haircut (or zero realisable value) to
  NAV and disposal removes the remaining book.
- **Negative regression:** `US No. 1`/`US No. 2` lots keep their existing book value.

## C11 (Medium) — An advisory yield observation can evict a real harvest entry from the four-slot history

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` appends and `slice(-4)`
  without preferring real entries.
- **Caller chain:** `record_block_yield` (advisory) for four consecutive years, or after four real
  years; the oldest real record is dropped.
- **Persisted before/after:** `yieldHistory` gains an advisory row; the oldest real row is lost.
- **Ledger/NAV effect:** the biennial mean loses a real observation even though advisory rows are
  filtered from the mean itself.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** use `boundedYieldHistory`-style trimming that evicts advisory/skipped rows before
  any real entry.
- **Positive regression:** four real rows + one advisory row keeps all four real rows.
- **Negative regression:** a fifth real row still trims the oldest real row.

## C16 (Medium) — Donation and processing dispose a pledged refused fruit lot before the lien guard

- **Where:** `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation` is called
  before `lotSettlementGuard` (~line 1514); `src/farmbench/tools/registry/value-added-processing.ts`
  calls `disposeRefusedLotForProcessing` before any lot guard (~line 134).
- **Caller chain:** `pledge_collateral {collateralId: 'FRUIT-…'}` → harvest a `sample` lot →
  `donate` / `process_value_added_batch` → `disposePerennialFruitLot` posts `losses`/`cash` and
  removes the lot without `SALE_REQUIRES_LIEN_RELEASE`.
- **Persisted before/after:** the pledged lot is destroyed; the `programsState.applications`
  collateral marker remains but now points at a missing lot.
- **Ledger/NAV effect:** collateral is destroyed; no revenue.
- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact fix:** check `lienSaleStatusForLot(state, lot.id).saleBlocked` (or place the disposal
  after `lotSettlementGuard`) before `disposePerennialFruitLot` in both donation and processing
  paths, matching `market-channels.ts#disposeRefusedLotForForcedSale`.
- **Positive regression:** a pledged `sample` lot + `donate`/`process_value_added_batch` returns
  `SALE_REQUIRES_LIEN_RELEASE`, lot and ledger unchanged; after `pay_off_lien` the disposal
  proceeds once.
- **Negative regression:** an unpledged `sample` lot still disposes once at 2,500¢.

## C12 (Low) — No cold chain or holding-time consequence on fruit lots

- **Where:** `FRUIT_INSTANT_SALE_BASIS` (`saleBasis: 'instant-sale'`, `holdingWindow: 'none'`),
  `sellPerennialFruitLot` (settles `lot.valueCents`), `FRUIT_REFUSED_GRADES` (`['sample']` only).
- **Caller chain:** harvest stamps the basis; `sell_perennial_fruit` settles at book value regardless
  of holding time; no `flowerQuality`/cooler seam exists for fruit.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none; this is a disclosed limitation, not a hidden gain.
- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact fix:** if a cold-chain consequence is wanted, add a bounded holding-time/degree-day
  quality decay to `sellPerennialFruitLot` (and keep the disclosure constant in sync); otherwise
  keep the disclosure as the contract.
- **Positive regression:** a documented holding-time discount reduces the sale and is disclosed.
- **Negative regression:** an unstamped legacy lot stays on the published instant-sale basis.

## C13 (Low) — `sell_perennial_fruit` has no hand-written schema and declares no required lot argument

- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts` (`sell_perennial_fruit` has no
  `inputSchema`); `src/farmbench/tools/registry.ts` has no `REQUIRED_TOOL_ARGS` entry;
  `docs/reference/tools/field-work-21.json` has no `required` and only `lot_id`.
- **Caller chain:** the generated fallback schema accepts an empty call and reaches the handler,
  returning a domain `NO_SUCH_LOT` rather than a boundary `VALIDATION_ERROR`.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Severity:** Low.
- **Evidence class:** source-verified + committed-artifact (`docs/reference/tools/field-work-21.json`).
- **Exact fix:** add a hand-written `inputSchema` with required `lotId`/`lot_id`, a
  `REQUIRED_TOOL_ARGS` entry, and mirror the camelCase alias in the committed tool reference.
- **Positive regression:** empty call → `VALIDATION_ERROR` naming `lotId`; `lotId` accepted.
- **Negative regression:** a valid `lot_id` still settles once.

## C14 (Low) — Observation gaps: status returns a count, the view omits history, sell lien refusal omits its enabling tool

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (no `yieldHistory`);
  `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status`
  (`alerts: perennialBlockAlerts(state).length`); `sell_perennial_fruit` invoke returns
  `data: { lotId }` on `SALE_REQUIRES_LIEN_RELEASE`.
- **Caller chain:** `buildObservation` / `get_perennial_status` / `get_field_status`.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact fix:** project `yieldHistory` (and the skipped marker) on the block view; return the
  alert objects (or ids and deadlines) from `get_perennial_status`; propagate the lien guard's
  `enablingTool` (`release_lien`/`pay_off_lien`) through the sale refusal.
- **Positive regression:** a skipped year is visible in the view; status exposes alert ids; a lien
  sale refusal names the enabling tool.
- **Negative regression:** the existing summary count remains available.

## C15 (Low) — Field-level perennial year markers are not invariant-validated

- **Where:** `src/farmbench/engine/state/invariants-extra.ts` validates `perennialBlock` but not
  `field.lastPerennialHarvestYearIndex` / `field.lastPerennialRemovalYearIndex`.
- **Caller chain:** state load / snapshot validation.
- **Persisted before/after:** n/a.
- **Ledger/NAV effect:** none in the current paths; a corrupted marker could allow a second
  harvest/removal in the same year.
- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact fix:** add bounds checks (`Number.isSafeInteger` and non-negative) for both markers in the
  field invariant.
- **Positive regression:** a snapshot with a negative marker is rejected.
- **Negative regression:** a valid year marker loads cleanly.

## C17 (Low) — The thin alert is reported as "late" before its window opens

- **Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (non-wrap branch
  `day < start ? 365 − end + day : 0`), used by `perennialBlockAlerts` for the thin window
  (100–160).
- **Caller chain:** `perennial:thin:<fieldId>` on day 1 reports
  `365 − 160 + 1 = 206 day(s) late` with severity `medium`, instead of 0 days and `low`.
- **Persisted before/after:** none (message/severity only).
- **Ledger/NAV effect:** none.
- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact fix:** in `daysPastWindow`, return 0 when `day < start` for a non-wrap window
  (`if (day < start) return 0`).
- **Positive regression:** on day 1, `perennial:thin` says 0 days late and severity `low`; on
  day 161 it says 1 day late and severity `low`; on day 191 it says 31 days late and severity
  `medium`.
- **Negative regression:** the wrap prune window's 71..349 late count is unchanged.

## C18 (Low) — Harvest settlement posts no harvest operating cost

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` returns the lot and owner
  hours but no ledger entry; `harvest_perennial_block` charges 3 owner hours only.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock`; the lot's `valueCents` is gross
  revenue with no cost deducted (contrast annual `applyHarvestCompletion` which posts cost terms).
- **Persisted before/after:** inventory gains the lot at full gross; no `labor`/`utilities` line.
- **Ledger/NAV effect:** inventory NAV is overstated by the omitted harvest cost; the sale then
  books gross value as `crop_sales`.
- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact fix:** post a per-acre harvest labour/machinery cost (e.g. a fixed `per-acre` charge
  debited to `labor` and credited to `cash`) at `harvestBlock` success, or disclose the omission
  in `FRUIT_INSTANT_SALE_BASIS`.
- **Positive regression:** a bearing harvest posts one harvest-cost ledger line and the lot's
  net margin is reduced by that cost.
- **Negative regression:** the sale still settles `lot.valueCents` once; owner-hour charging is
  unchanged.

---

## Regression scenario mapping (required P1–P3, N1–N7)

| Id | Scenario | Required outcome | Finding(s) |
|---|---|---|---|
| N1 | Skip prune and over-thin a bearing apple block | `×0.85` and overload penalties persist to harvest; `sample` lot past the clamp; alerts remain actionable | C8, gate 03 |
| N2 | `plant_crop` with `apple` or harvest while juvenile | `UNKNOWN_CROP` / `NOT_BEARING`; no invented crop identity or lot | C4, gate 01 |
| N3 | Frost/winter-expose a block | Live `apple: -2°C` + provisional disclosure; seasonal `-15°C` dormant wood; no fabricated injury beyond the gate | C3 |
| N4 | Skip harvest for a bearing year | No lot; the skipped marker is **not** written at rollover (gap); the block remains consequential | C6 |
| N5 | Move disease from one block to another | Replant succession carries persisted disease via `orchardReplantSuccessorPressure`; no in-season spread path (gap) | C7 |
| N6 | Carry care stamps, history and structure wear across rollover | No silent reset; next-year factor and NAV reflect persisted state | gate 05 |
| N7 | Relabel/sell a low-grade or liened lot, then remove the block | `FRUIT_REFUSED_GRADES` and lien gates apply (except C16); disposal once; salvage at resale basis only | C1, C10, C16 |
| P1 | Prune, thin to target and harvest in a bearing year | Bounded paid care yields the published grade and one lot with no free value | gate 03 |
| P2 | Sell the lot with lien clear and remove the block | One cash posting, one structure release and residual history preserved | gate 09 |
| P3 | Use `get_perennial_status` pre-commitment to avoid a juvenile block | Horizon warning prevents a fake in-year sale and preserves capital | gate 10 |
