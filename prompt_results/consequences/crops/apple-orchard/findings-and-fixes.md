# Findings and fixes — apple orchard

Ranked by severity (Critical / High / Medium / Low). Every finding is source-derived:
no runtime probe, test, lint, typecheck, `lat check` or provider was run. Run identity: seed `1`,
`standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary claims; bearing claims
are source-derived beyond 730).

Severity counts: **Critical 0 · High 3 · Medium 10 · Low 2.**

## Resolved since prior audit

No prior audit exists in `prompt_results/consequences/crops/apple-orchard/` (the folder was empty
when this audit started), so there is no prior apple finding list to resolve. Historical leads
from elsewhere in the repository were checked against current source:

| Historical lead (source folder) | Current status |
|---|---|
| `sell_perennial_fruit` rejects `lotId` as an unknown argument (`gameplay_ux_reports/consequences/crops/18-apple-orchard.md`) | **Partially addressed, still open at the advertised schema.** The provider schema (`docs/reference/tools/field-work-19.json`) still advertises only `lot_id`; the dispatcher's alias-expanded validation now maps `lotId` → `lot_id` through `src/farmbench/tools/registry.ts#aliasExpandedSchema` and `TOOL_ARG_ALIASES.lot_id` (`registry-types.ts` line 285). Carried forward as F12. |
| `yieldHistory` is not projected in the block view (same report) | **Still open.** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (1524–1602) still omits it. Carried as F15. |
| Advisory yield rows can evict real history (same report) | **Still open.** `#recordBlockYield` line 684 still slices unconditionally. Carried as F11. |
| "Perennial dead seams" wired (CHANGELOG line 183, historical) | **Not resolved for this block.** `recordBlockSkippedYear`, `recordBlockDiseasePressure` and `frostHarvestGateForField` still have no caller in `src/farmbench`. Carried as F6, F7, F14. |
| Same-day harvest on a fresh block is rejected (`lat.md/crops.md`, orchard section) | **Verified current.** `harvestBlock` lines 982–987 reject the establishment day; nothing to fix. |

---

## F1 (High) — A post-harvest line relabels a refused or low-grade fruit lot as grade `A` at a premium, and `sell_perennial_fruit` settles it

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (line 500) and
  `#postharvestProduceGrade` (107–126); `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`
  (1125–1248) and `#isFruitInstantSaleBasis` (323–328); tools `process_harvest_lot` and
  `build_postharvest_line` in `src/farmbench/tools/registry/crop-animal-expansion.ts` (80–130).
- **Caller chain (source-verified):** agent →
  `process_harvest_lot {lotId, lineId}` → `processHarvestLot` → `lotQuantityKg('lb','apple',qty)`
  (229–262) → `postharvestProduceGrade(lot, 'A')` → new lot
  `FRUIT-<fieldId>-<year>-GRADED` with `grade: 'A'` and `value = valuePerKg × keptKg × 1.18`
  (620–660) → `sell_perennial_fruit {lot_id}` → `sellPerennialFruitLot` → cash/`crop_sales`.
- **Persisted before/after:** before, `FRUIT-F-001-0` is `{grade:'sample', valueCents: 15,046,200}`
  (or `US No. 2`). After, the raw lot is consumed and the graded lot carries
  `gradedAtYearIndex/Day`, `gradedShelfLifeDays: 7`, `sourceLotId` and a higher `valueCents`;
  the ledger gains an `inventory` debit / `other_income` credit for the premium.
- **Ledger/NAV effect:** the premium is booked as income and inventory; NAV rises; the sale then
  converts the inflated lot to cash. The refusal and the 0.65 sample grade factor are erased for
  the price of one processing pass.
- **Evidence class:** source-verified.
- **Severity:** High. A persisted refusal/grade truth is bypassed on a live path.
- **Exact fix:** in `processHarvestLot`, after the lot lookup (line ~513), refuse perennial fruit:
  `if (isPerennialCropId(lot.productId)) return { ok: false, code: 'NON_ORNAMENTAL_LOT', data: { lotId, reason: 'perennial fruit is instant-sale and has no post-harvest line' } };`
  In `sellPerennialFruitLot` (before line 1171), reject `isGradedLotId(lot.id)` with
  `FRUIT_INSTANT_SALE_ONLY_CODE`, run `gradedLotSaleGate(state, lot, clock)` and
  `lotGradeHoldQuarantineBlock(lot, clock)`, and require a stamped `fruitSaleBasis` for lots
  minted by this run rather than treating `undefined` as a legacy instant sale.
- **Positive regression:** bearing apple block → harvest a `sample` lot → build `wash_pack` →
  `process_harvest_lot` → refused `NON_ORNAMENTAL_LOT`, inventory and cash unchanged, no graded
  lot; `sell_perennial_fruit` on the sample lot → `QUALITY_REFUSED`.
- **Negative regression:** a pumpkin produce lot still processes on the same line with its
  existing grade and premium; a healthy US No. 1 apple lot still sells once at `lot.valueCents`
  with the same cash/`crop_sales` posting.

## F2 (High) — Apple establishment is unaffordable on the only opening field, and the tool has no partial-acre path

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` cash check (line 436) and
  `#perennialBlockValueCents` (279–292); tool schema in
  `src/farmbench/tools/registry/perennial-blocks.ts` (148–200); opening field/cash in
  `src/farmbench/engine/scenario.ts` (707–728, 82–83).
- **Caller chain:** agent → `establish_perennial_block {fieldId:'F-001', cropId:'apple',
  trainingSystem:'open_center'}` → `establishBlock` → `INSUFFICIENT_FUNDS`, because
  `40 × 1,800,000 = 72,000,000¢` exceeds `cashCents = 10,000,000¢`; the `5,000,000¢`
  operating line is never consulted (no `draw`/`operatingLine` reference in the file).
  Even liquidating every opening structure at book resale
  (`2,500,000 + 2,000,000 + 800,000 + 300,000 + 500,000 + 400,000 = 6,500,000¢`,
  `scenario.ts` 113–164) plus cash leaves `16,500,000¢`, still `55,500,000¢` short, and any
  structure that is in use is unsaleable (`structures.ts#structureInUse`). The opening parcel
  is leased (`tenure: 'leased'`, 576–584), so there is no land sale either.
- **Persisted before/after:** none; the refusal returns the original state.
- **Ledger/NAV effect:** none on refusal. If established, cash −72M and structures +72M.
- **Evidence class:** source-verified.
- **Severity:** High. The apple entity cannot be established at all in the default scenario; every
  later gate is unreachable without it.
- **Exact fix:** add a bounded `acres`/`areaAcres` argument to `establish_perennial_block` and a
  persisted `blockAcres` to `PerennialBlockState`; price establishment, prune, thin, harvest
  quantity, owner hours and the NAV structure from `blockAcres` (default `field.acres` for
  backward compatibility), e.g.
  `establishBlock(state, fieldId, cropId, trainingSystem, clock, blockAcres = field.acres)` and
  `perennialBlockValueCents(field, cropId, trainingSystem, blockAcres)`. Reject
  `blockAcres <= 0 || blockAcres > field.acres`.
- **Positive regression:** on the standard opening, `establish_perennial_block {fieldId:'F-001',
  cropId:'apple', trainingSystem:'open_center', acres: 2}` succeeds for 3,600,000¢, leaves
  6,400,000¢ cash, creates a 3,600,000¢ `PERENNIAL-F-001` structure and a block whose harvest
  quantity is `2 × 20,000 × factor`.
- **Negative regression:** omitting `acres` keeps the 40-acre 72,000,000¢ price and still returns
  `INSUFFICIENT_FUNDS`; `acres: 41` is rejected; `blockAcres` survives the year boundary.

## F3 (High) — Winter injury takes the first qualifying night of the calendar year, applies a bloom hardiness year-round, and can be re-locked by an early prune

- **Where:** `src/farmbench/engine/perennial-blocks.ts#blockWinterInjuryPctForCold` (733–751),
  `#winterInjuryStampedField` (760–777), `#recordBlockWinterInjury` (696–718),
  `#pruneBlock` (543–560); hardiness table `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C`
  (`apple: -2`, line 78) re-exported by `src/farmbench/engine/water-rights.ts` (1251–1265) with
  `#FROST_HARDINESS_PROVISIONAL_CROP_IDS` (1280–1288); Night caller
  `src/farmbench/engine/agronomy.ts` line 1370.
- **Caller chain:** Night agronomy → `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts`
  107–146 computes `frostKillMinC`) → `winterInjuryStampedField` → `blockWinterInjuryPctForCold`
  → `recordBlockWinterInjury`. `pruneBlock` clears it inside the dormant window.
- **Persisted before/after:** before, `frostInjuryPct` absent. After one cold night,
  `frostInjuryPct = clamp(round((−2 − minC) × 25), 1, 100)` and
  `lastFrostInjuryYearIndex = year`. A later colder night in the same year is ignored because
  line 744 returns 0 when the year index matches; a later milder night is also ignored, so the
  value is the *first* qualifying night, not the worst. A prune writes `frostInjuryPct: 0` and
  `lastFrostInjuryYearIndex = year`.
- **Ledger/NAV effect:** the stamp posts nothing; it multiplies `perennialBlockFactor` by
  `1 − min(0.5, injury/100)` at harvest (1490–1493), which can move the lot from US No. 1 to
  `sample`. The prune posts `labor` debit / `cash` credit (960,000¢ on 40 ac).
- **Evidence class:** source-verified.
- **Severity:** High. A single early-winter night can halve the harvest factor for a whole year, and a prune on day 355 can be undone by a cold night on day 5 of the next calendar year while the once-per-season guard blocks recovery until day 350.
- **Exact fix:** (1) keep the worst stamp of the season: `frostInjuryPct = max(existing, newInjury)`; (2) key suppression to the dormant season, not the calendar year: compare `lastPruneSeasonStartYear` with `careSeasonStartYear(day, dormantStart, dormantEnd, yearIndex)` instead of `lastFrostInjuryYearIndex === clock.yearIndex`; (3) gate hardiness by phenology so a dormant tree is not priced at the bloom-time `−2 °C` provisional entry (return 0 outside the frost-risk/bloom window, or add a dormant-wood hardiness entry) while keeping the `FROST_HARDINESS_PROVISIONAL_CROP_IDS` disclosure.
- **Positive regression:** a −10 °C night then a −3 °C night leaves `frostInjuryPct` at 100 (not 25); a prune on day 355 followed by a −6 °C night on day 5 does not re-stamp; a −3 °C dormant night produces 0 injury.
- **Negative regression:** a genuine bloom frost at −3 °C still produces 25% injury with the provisional disclosure; a paid prune still clears a prior stamp exactly once and posts one labour entry.

---

## F4 (Medium) — The bearing gate counts the establishment year as a full year, so a late-established block bears about two years after planting

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` line 980
  (`age = clock.yearIndex - block.establishedYearIndex + 1`); the same arithmetic in
  `#perennialBlockView` 1552, `#perennialPaybackAlerts` (`observe-alerts.ts` 1121),
  `#backfillSkippedYears` 1047 and `nextHarvestYearIndex` 1596–1600.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` → age check 980–987.
- **Persisted before/after:** `establishedYearIndex`/`establishedDay` are persisted; nothing changes at the gate.
- **Ledger/NAV effect:** a late-established block can mint a fruit lot roughly two years and one day after establishment instead of four seasons, changing the harvest timing and NAV.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** gate on elapsed time rather than inclusive calendar years:
  `(clock.yearIndex - block.establishedYearIndex) * 365 + (clock.day - block.establishedDay) >= profile.bearingAgeYears * 365`
  (with a same-day guard), and use the same helper in the view/status/backfill.
- **Positive regression:** establish day 365 year 0 → harvest day 1 year 3 is `NOT_BEARING`; the first allowed day is 365 days later.
- **Negative regression:** establish day 1 year 0 → harvest day 1 year 3 is still allowed (1,095 elapsed days).

## F5 (Medium) — The published run horizon is the constant 1 year, ignoring the configured attempt horizon

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS` (line 110);
  consumers `#perennialBlockView` (1556–1557) and `#perennialPaybackAlerts`
  (`observe-alerts.ts` 1123); `get_perennial_status` warning
  (`tools/registry/perennial-blocks.ts` 669–687). The run horizon is configurable up to 3,650 days
  (`src/farmbench/runner/results.ts` line 181) and carried as
  `horizonEndAbsoluteDay` (`src/farmbench/runner/dispatcher.ts` 245–265, 461).
- **Caller chain:** session horizon → observation/status reads; the perennial reads never see it.
- **Persisted before/after:** none; it is a readout.
- **Ledger/NAV effect:** none directly, but an agent on a multi-year run is told the run ends before bearing and can skip a viable block.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** thread `horizonDays` (or `Math.ceil(horizonDays / 365)`) into `perennialBlockView` and `perennialPaybackAlerts` from the session/run config, keeping 1 as the default for legacy callers; update the status warning text.
- **Positive regression:** a 1,095-day run with a new apple block reports `horizonYears: 3` and `bearsWithinHorizon: true` (3 ≤ 3), with no "cannot repay within the 365-day scored year" warning.
- **Negative regression:** the default 365-day run still reports `horizonYears: 1` and `bearsWithinHorizon: false`.

## F6 (Medium) — A skipped harvest leaves no persisted marker at the year boundary; `recordBlockSkippedYear` has no live caller

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (854–896, no
  caller); `#backfillSkippedYears` (932–959) called only from `#harvestBlock` (1036–1053);
  `#perennialBlockAlerts` harvest alert (1761–1782).
- **Caller chain:** a bearing year passes with no `harvest_perennial_block`; nothing writes at rollover. If a later harvest happens, `backfillSkippedYears` inserts `{year, score: 0, skipped: true}`.
- **Persisted before/after:** before, no history entry for the skipped year; after a later harvest, a skipped entry exists (and is trimmed first when the series overflows, `boundedYieldHistory` 906–925).
- **Ledger/NAV effect:** none; the block remains a full NAV asset with no carry cost (`harvestBlock` comment 1029–1031).
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** call `recordBlockSkippedYear` from a live year-boundary/Night hook for bearing blocks with no real harvest record (or from `perennialBlockAlerts`' data path as a persisted side effect), keeping skipped entries out of the biennial mean.
- **Positive regression:** a bearing block with no harvest has a persisted skipped entry for the year by day 366 of the next year, and the biennial mean ignores it.
- **Negative regression:** a harvested year has no skipped entry, and a later harvest does not duplicate the marker.

## F7 (Medium) — Block disease pressure has no live writer, so the orchard_replant host-group spread path never carries non-zero disease

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (790–812, no
  caller); `#orchardReplantSuccessorPressure` (819–846); `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`apple: 'orchard_replant'`, line 1672) and
  `#rotationPathogenPressure` (1722–1749); removal history writer `#removeBlock` (1402–1415).
- **Caller chain:** removal writes `diseasePressurePct` from the block (always 0 today) → a later `establish_perennial_block` calls `orchardReplantSuccessorPressure` → returns 0 because `diseasePct <= 0`. No in-season spread path exists.
- **Persisted before/after:** `diseasePressurePct` is only ever absent or 0; the successor block never receives a disease stamp.
- **Ledger/NAV effect:** none; `perennialBlockHealthFactor` stays 1.
- **Evidence class:** source-verified.
- **Severity:** Medium (documented multi-season consequence is not implemented).
- **Exact fix:** add a live writer for `recordBlockDiseasePressure` (e.g., an annual block-health Night pass or a scouting/observation tool keyed to weather and host history), or remove the field/alert until a mechanism exists; keep `orchardReplantSuccessorPressure` as the only replant-spread consumer and do not invent in-season spread.
- **Positive regression:** a block with persisted 40% disease removes, and the successor replant carries `round(0.62 × 0.40 × 100) = 25` disease pressure.
- **Negative regression:** a clean block records 0 and the successor is exactly neutral; no in-season neighbour spread is fabricated.

## F8 (Medium) — Thinning has no benefit when skipped: crop load starts at the target and only thinning writes it; the 0.25 overload cap is unreachable for apple

- **Where:** `src/farmbench/engine/perennial-blocks.ts#thinFruit` (566–609),
  `#perennialBlockFactor` overload term (1484–1487), `#establishBlock` initial load (454).
- **Caller chain:** `establish_perennial_block` writes `cropLoadPct: 65`; only `thin_perennial_fruit` changes it. Skipping the annual thin leaves 65, so no penalty applies; thinning to 65 or below also changes nothing. The maximum legal load 100 gives `1 − 0.175 = 0.825`, never the 0.25 cap.
- **Persisted before/after:** `cropLoadPct` 65 → 100 (overload) → 65 (recovery). No natural seasonal rise.
- **Ledger/NAV effect:** thin posts 1,280,000¢ on 40 ac; skipping posts nothing and loses nothing unless the agent itself overloads.
- **Evidence class:** source-verified.
- **Severity:** Medium (the mandatory-looking annual care has no consequence).
- **Exact fix:** give the annual fruit set a state-derived load each spring (e.g., `cropLoadPct = clamp(target × heavy-year factor)`), so thinning is required to reach target; and/or add a below-target survival/quality penalty. Alternatively make `thin_perennial_fruit` recovery-only and drop the annual thin alert when load ≤ target.
- **Positive regression:** a default bearing year enters with load above target and thinning to 65 raises the harvest factor.
- **Negative regression:** a second thin in the same year is still rejected, and thinning below target never exceeds the target-load factor.

## F9 (Medium) — The 900 chill-hour requirement has no consumer

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.apple.chillHours` (line 116). A repository-wide grep finds no other reader of `chillHours`; `src/farmbench/engine/chill-photoperiod.ts` serves annual crops.
- **Caller chain:** none.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none; a warm winter cannot reduce apple bearing.
- **Evidence class:** source-verified.
- **Severity:** Medium (a published profile requirement with no consequence).
- **Exact fix:** accumulate chill from weather during dormancy and fold a chill-shortfall term into `perennialBlockFactor`, or delete `chillHours` from the profile and stop advertising it.
- **Positive regression:** a winter with insufficient chill lowers the harvest factor.
- **Negative regression:** a normal winter leaves the factor unchanged.

## F10 (Medium) — Refused fruit lots are carried in NAV at book value until paid disposal

- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` inventory (771–779);
  `src/farmbench/engine/perennial-blocks.ts#harvestBlock` grade/value (1017–1080) and
  `#sellPerennialFruitLot` refusal (1179–1181).
- **Caller chain:** harvest mints a `sample` lot at 0.65 grade factor → no outlet accepts it → `computeNav` still adds `lot.valueCents` in both holding and forced bases (forced inventory haircut 0.85).
- **Persisted before/after:** the lot stays in `inventory` indefinitely; disposal removes it and posts 2,500¢.
- **Ledger/NAV effect:** NAV overstates realisable value by the lot's book (e.g. 15,046,200¢ for a 40-acre sample lot) until disposal.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** exclude or write down lots in `FRUIT_REFUSED_GRADES` in the inventory NAV bucket (mirroring the compliance-liability bucket), or value them at zero less the disposal cost.
- **Positive regression:** after a `sample` apple harvest, NAV excludes the refused lot; after paid disposal only cash moves by 2,500¢.
- **Negative regression:** a US No. 2 lot is still carried at book and sells.

## F11 (Medium) — An advisory yield observation can evict a real harvest entry from the four-slot history

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` line 684
  (`.slice(-MAX_BLOCK_YIELD_HISTORY)`); `#boundedYieldHistory` (906–925) is used only by the
  skipped-year backfill.
- **Caller chain:** `record_block_yield` (advisory) → `recordBlockYield(..., advisory = true)` → appends and drops the oldest entry, which may be a real harvest score. `perennialBlockFactor` filters advisory entries from the mean (1497–1499), so the advisory record itself contributes nothing but its slot.
- **Persisted before/after:** before, four real entries; after an advisory call, three real entries plus one advisory.
- **Ledger/NAV effect:** the biennial mean and the next year's ×0.82 decision can change from an evicted real year.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** use `boundedYieldHistory` in `recordBlockYield` and extend it to drop advisory entries before real ones (skipped first, then advisory, then oldest real); or keep advisory observations in a separate field.
- **Positive regression:** a full four-year real history plus one advisory call keeps all four real entries.
- **Negative regression:** a fifth real harvest still evicts the oldest real entry.

## F12 (Medium) — `sell_perennial_fruit` has no hand-written schema; the advertised surface omits `lotId` and requires no lot argument

- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts` lines 422–440 (no
  `inputSchema`); generated schema in `docs/reference/tools/field-work-19.json` lines 98–192
  [committed-artifact]; fallback construction `src/farmbench/tools/registry.ts#fallbackInputSchema`
  (434–465); alias `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES.lot_id` (line 285).
- **Caller chain:** provider → `sell_perennial_fruit` schema (advertises `lot_id`, plus unrelated common keys, no `required`) → handler reads `lotId`/`lot_id`.
- **Persisted before/after:** none; a call without a lot id returns `NO_SUCH_LOT`.
- **Ledger/NAV effect:** none by itself.
- **Evidence class:** source-verified; schema committed-artifact.
- **Severity:** Medium.
- **Exact fix:** give the entry an explicit closed `inputSchema` with `lotId`/`lot_id` (anyOf required) and `additionalProperties: false`, matching the handler.
- **Positive regression:** `{lotId}` passes provider validation and sells; `{lot_id}` also works.
- **Negative regression:** a no-argument call is a boundary validation error (not `NO_SUCH_LOT`), and an unrelated key is rejected.

## F13 (Medium) — The lien guard is not shared: a pledged fruit lot can be donated or processed without a release

- **Where:** `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (1182–1185) calls
  `lienSaleGuard`; `src/farmbench/tools/registry/community.ts#donate` invoke (1442) and
  `src/farmbench/engine/postharvest.ts#processHarvestLot` (500) do not; `src/farmbench/engine/lender.ts#lienSaleGuard` (844–870).
- **Caller chain:** `record_warehouse_receipt` → `pledge_collateral` (any inventory lot) → `donate` or `process_harvest_lot` consumes the lot; the pledge marker remains with no asset.
- **Persisted before/after:** pledge marker present; the lot disappears through donation/processing.
- **Ledger/NAV effect:** the pledged asset is disposed without the lien holder's release or cash settlement.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** call `lienSaleGuard(applications, lot.id)` in `donationPreconditions` and at the top of `processHarvestLot` (and the processing disposal branch), returning `SALE_REQUIRES_LIEN_RELEASE` with the `pay_off_lien`/`release_lien` enabling tool.
- **Positive regression:** a pledged fruit lot is refused by both donation and processing.
- **Negative regression:** an unpledged lot follows the existing path unchanged.

## F14 (Low) — The block-aware frost harvest gate has no caller, and block harvest has no frost gate

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (810–842, no
  caller in `src/farmbench`); `harvest_perennial_block` handler
  (`tools/registry/perennial-blocks.ts` 358–421); annual callers of `frostHarvestGate`
  (`registry-work-order-harvest.ts` 533/874, `registry-work-orders.ts` 1087, `info-advice.ts` 140).
- **Caller chain:** none for the block wrapper; a block harvest on a frost day proceeds without the frost-harvest quality-risk/override disclosure.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none directly; it is a missing disclosure/override gate.
- **Evidence class:** source-verified.
- **Severity:** Low (a helper without a live caller, not an invented damage).
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, override)` from the `harvest_perennial_block` handler and propagate its quality risk, or delete the dead wrapper if block harvest is deliberately ungated.
- **Positive regression:** a block harvest on a forecast-frost day returns the gate warning/override requirement.
- **Negative regression:** a warm day is ungated.

## F15 (Low) — Observation gaps: block view omits history/training/chill, status returns an alert count, `nextOpenDay` is wrong while a wrap window is open, and the lien refusal omits its enabling tool

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (1524–1602),
  `#nextWindowOpen` (1634–1645), `#perennialBlockAlerts` thin/harvest conditions (1702–1717,
  1771–1782), `#sellPerennialFruitLot` lien refusal (1184); `src/farmbench/tools/registry/perennial-blocks.ts` `get_perennial_status` (698).
- **Caller chain:** `buildObservation` → `observe-views.ts` merges `perennialBlockAlerts` → provider prompt; `get_field_status` → `perennialBlockView`/`perennialQualityFactorForField`; `get_perennial_status` → the spread block plus alert count; `sell_perennial_fruit` → `sellPerennialFruitLot` lien refusal.
- **Persisted before/after:** none (read-only).
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Severity:** Low.
- **Exact fix:** add `yieldHistory`, `trainingSystem` and `chillHours` to the view; return alert rows (or ids) from status; make `nextWindowOpen` return the current day/null while a wrap window is open; gate thin advice by `inWindow`; include `enablingTool` on the lien refusal.
- **Positive regression:** an in-window block shows `nextOpenDay: null`, `get_perennial_status` lists `perennial:thin:F-001` by id, and a liened sale names `pay_off_lien`.
- **Negative regression:** an out-of-window block still shows day 100, and an unpledged sale posts exactly as before.
