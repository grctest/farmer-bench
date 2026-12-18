# Findings and fixes — apple orchard

Severity-ranked source-verified findings from the current codebase. No test, lint, typecheck,
`lat check`, full check, dispatcher probe or live provider was run. Run identity: seed `1`,
`standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days (bearing derived
from source arithmetic). Evidence classes: **source-verified** unless marked **committed-artifact**.

**Severity counts: Critical 1 · High 3 · Medium 9 · Low 2.**

## Resolved since prior audit

The prior report at `prompt_results/consequences/crops/apple-orchard/` was read as a **historical
lead only**. Its findings were re-checked against current source. Only one finding was *partially*
resolved; one was *narrowed* but not resolved. None of the other findings was resolved.

| Prior finding | Current status | Implementing symbol / evidence |
|---|---|---|
| F1 post-harvest grade laundering | **Still open, narrowed.** Only `flower_grading` now refuses non-flower lots; the other four grade-`A` lines still accept apple/lb lots and `sellPerennialFruitLot` still settles them. | Partial guard `src/farmbench/engine/postharvest.ts#processHarvestLot:549–552`; no `isPerennialCropId` in the file; `sellPerennialFruitLot` has no `isGradedLotId`/`gradedLotSaleGate`. Current finding F1 below. |
| F2 unaffordable 40-acre block | **Still open.** | `establishBlock:436`, `perennialBlockValueCents:279`, `scenario.ts:82,710`; no `acres` argument in the tool schema. |
| F3 winter-injury first-night/year lock | **Still open.** | `blockWinterInjuryPctForCold:744` still keys suppression to `lastFrostInjuryYearIndex === clock.yearIndex`; no phenology gate. |
| F4 bearing gate counts establishment year | **Still open.** | `harvestBlock:980`, `perennialBlockView:1552`, `perennialPaybackAlerts:1121`. |
| F5 constant 1-year horizon | **Still open.** | `PERENNIAL_RUN_HORIZON_YEARS:110`; view signature takes no horizon. |
| F6 skipped harvest has no live year-boundary writer | **Still open.** | `recordBlockSkippedYear:854` still has no caller; only `backfillSkippedYears` from `harvestBlock`. |
| F7 block disease has no live writer | **Still open.** | `recordBlockDiseasePressure:790` still has no caller; only replant succession consumes the stamp. |
| F8 thin has no benefit when skipped | **Still open.** | `establishBlock:454` still writes `cropLoadPct:65`; only `thinFruit` changes it. |
| F9 `chillHours` has no consumer | **Still open.** | Only literal definition at `PERENNIAL_PROFILES.apple.chillHours:116`; no engine reader. |
| F10 refused lots carried in NAV at book | **Still open.** | `scoring.ts#collectRawSums:771–779` still sums every lot. |
| F11 advisory row can evict real history | **Still open.** | `recordBlockYield:684` still uses `.slice(-MAX_BLOCK_YIELD_HISTORY)`. |
| F12 `sell_perennial_fruit` schema omits `lotId`/required | **Still open.** | Registry entry 422–440 still has no `inputSchema`; `docs/reference/tools/field-work-19.json` still advertises only `lot_id` (**committed-artifact**); dispatcher alias `TOOL_ARG_ALIASES.lot_id:285` still maps it. |
| F13 lien guard not shared | **Partially resolved — free laundering removed, lien gap open.** Paid disposal routing was added for refused lots. | Implementing symbols: `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation:226`, `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing:39`, `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale:209` (all call `disposePerennialFruitLot`). **Still open:** `disposePerennialFruitLot:1257` itself has no `lienSaleGuard`; `processHarvestLot` has no lien guard. Current finding F13 below. |
| F14 block-aware frost harvest gate has no caller | **Still open.** | `water-operations.ts#frostHarvestGateForField:810` no caller in `src/farmbench`; `harvest_perennial_block` handler does not call it. |
| F15 observation/schema gaps | **Still open.** | `perennialBlockView:1524–1602`, `nextWindowOpen:1634`, status alert count `:698`, lien refusal `:1183`. |

---

## F1 (Critical) — Post-harvest line relabels a refused/low-grade apple lot to grade `A` and the fruit outlet settles it

- **Where:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:46–102` (`wash_pack`, `hydro_cooler`,
  `forced_air_cooler`, `grader_sizer` all `grade:'A'`, premium 10–22%), `#processHarvestLot:500–674`,
  `#postharvestProduceGrade:107–126`; `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:1125–1248`,
  `#isFruitInstantSaleBasis:323–328`, `#FRUIT_REFUSED_GRADES:295`; tools `build_postharvest_line`/
  `process_harvest_lot` in `tools/registry/crop-animal-expansion.ts`.
- **Caller chain (source-verified):** agent → `process_harvest_lot {lotId:'FRUIT-F-001-3', lineId}` →
  `processHarvestLot` (`lotQuantityKg('lb','apple',qty)` at 553 → `postharvestProduceGrade(lot,'A')`
  at 651 → new lot `FRUIT-F-001-3-GRADED` with `grade:'A'`, `valueCents = processedValue`,
  no `fruitSaleBasis`, `sourceLotId` set) → `sell_perennial_fruit {lot_id}` → `sellPerennialFruitLot`
  → `cash` debit / `crop_sales` credit.
- **Persisted before/after:** before, lot is `{grade:'sample', valueCents, fruitSaleBasis:{instant-sale}}`
  or `US No.2`. After, raw lot consumed; graded lot carries `gradedAtYearIndex`/`gradedDay`,
  `gradedShelfLifeDays:7`, `sourceLotId` and a higher `valueCents`; `inventory`/`other_income` premium.
- **Ledger/NAV effect:** a lot the code declares must mint no revenue at processing
  (`sellPerennialFruitLot:1176–1178`) is converted to cash above its refusal/book truth; NAV rises.
- **Evidence class:** source-verified.
- **Severity:** Critical. A live public path mints realisable cash from a refused lot and erases the
  persisted grade truth.
- **Exact fix:** in `processHarvestLot`, immediately after the lot lookup (after line 515), refuse
  perennial fruit on *every* line:
  `if (isPerennialCropId(lot.productId)) return { ok:false, code:'NON_ORNAMENTAL_LOT', data:{lotId, reason:'perennial fruit is instant-sale and has no post-harvest line'} };`
  (import `isPerennialCropId` from `perennial-blocks.ts`). In `sellPerennialFruitLot`, before line 1171,
  also reject graded ids and quarantined lots:
  `if (isGradedLotId(lot.id)) return { ok:false, code:FRUIT_INSTANT_SALE_ONLY_CODE };`
  then `const block = gradedLotSaleGate(state, lot, clock) ?? lotGradeHoldQuarantineBlock(lot, clock); if (block) return { ok:false, code:block.code };`
  and require a stamped `fruitSaleBasis` for lots minted this run rather than treating `undefined`
  as a legacy instant sale.
- **Positive regression (P1):** healthy `US No.1` apple lot still sells once at `lot.valueCents`
  with one `cash`/`crop_sales` posting; a pumpkin produce lot still processes on `wash_pack` with its
  existing grade and premium.
- **Negative regression (N8):** `sample` apple lot → `process_harvest_lot` refuses with
  `NON_ORNAMENTAL_LOT`, inventory/cash unchanged, no `-GRADED` lot; `sell_perennial_fruit` on the
  same lot → `QUALITY_REFUSED`; a previously graded id → `INSTANT_SALE_ONLY`.

## F2 (High) — Apple establishment is unaffordable on the only opening field and no partial-acre path exists

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:435–438`, `#perennialBlockValueCents:279–292`;
  tool schema `tools/registry/perennial-blocks.ts:148–200`; opening `src/farmbench/engine/scenario.ts:82,710`.
- **Caller chain:** `establish_perennial_block {fieldId:'F-001', cropId:'apple', trainingSystem:'open_center'}`
  → `establishBlock` → `costCents = 40 × 1,800,000 = 72,000,000¢ > cashCents 10,000,000¢` →
  `INSUFFICIENT_FUNDS`; the 5,000,000¢ operating line is never referenced.
- **Persisted before/after:** none on refusal; if affordable, cash −72M, structure +72M, block written.
- **Ledger/NAV effect:** none on refusal; every downstream gate is unreachable in the default scenario.
- **Evidence class:** source-verified.
- **Severity:** High.
- **Exact fix:** add a bounded `acres`/`areaAcres` argument to the tool schema and a persisted
  `blockAcres` to `PerennialBlockState`; price establishment, prune, thin, harvest quantity, owner
  hours and NAV structure from it, defaulting to `field.acres`:
  `establishBlock(state, fieldId, cropId, trainingSystem, clock, blockAcres = field.acres)`,
  `perennialBlockValueCents(field, cropId, trainingSystem, blockAcres)`; reject
  `blockAcres <= 0 || blockAcres > field.acres`.
- **Positive regression:** with `acres:2`, establishment costs 3,600,000¢, leaves 6,400,000¢ cash,
  creates a 3,600,000¢ `PERENNIAL-F-001` structure, and harvest quantity is `2 × 20,000 × factor`.
- **Negative regression:** omitting `acres` still returns `INSUFFICIENT_FUNDS` at 72,000,000¢;
  `acres:41` is refused; `blockAcres` survives rollover.

## F3 (High) — Winter injury takes the first qualifying night, applies bloom hardiness year-round, and can be re-locked by an early prune

- **Where:** `perennial-blocks.ts#blockWinterInjuryPctForCold:733–751`, `#winterInjuryStampedField:760–777`,
  `#recordBlockWinterInjury:696–718`, `#pruneBlock:543–560`; `weather.ts#FROST_CROP_HARDINESS_C:78` (`apple:-2`),
  `water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS:1280–1288`; Night caller `agronomy.ts:1370`.
- **Caller chain:** Night agronomy → `settleFieldWeatherAndSoil` → `winterInjuryStampedField` →
  `blockWinterInjuryPctForCold` → `recordBlockWinterInjury`; `pruneBlock` clears the stamp.
- **Persisted before/after:** `frostInjuryPct = clamp(round((−2−minC)×25),1,100)`,
  `lastFrostInjuryYearIndex = year`; later colder/milder nights the same year are ignored (line 744);
  a prune writes `frostInjuryPct:0`, `lastFrostInjuryYearIndex:year`, so a cold night on day 5 of the
  *next* year re-stamps while the prune season guard blocks recovery until day 350.
- **Ledger/NAV effect:** stamp posts nothing; at harvest `×(1−min(0.5,injury/100))`, clamp floor 0.6 →
  `sample`; prune posts 960,000¢ labour on 40 ac.
- **Evidence class:** source-verified.
- **Severity:** High.
- **Exact fix:** keep the season's worst value (`frostInjuryPct = Math.max(existing, newInjury)`);
  key suppression to the dormant season using `careSeasonStartYear(day, dormantStart, dormantEnd, yearIndex)`
  instead of `lastFrostInjuryYearIndex === clock.yearIndex`; gate hardiness by phenology (return 0
  outside the bloom/frost-risk window, or add a dormant-wood hardiness entry) while retaining the
  `FROST_HARDINESS_PROVISIONAL_CROP_IDS` disclosure.
- **Positive regression:** −10 °C then −3 °C leaves 100 (not 25); prune day 355 then −6 °C on day 5
  does not re-stamp; a dormant −3 °C night produces 0.
- **Negative regression:** a genuine bloom frost at −3 °C still produces 25% with provisional disclosure;
  a paid prune still clears a prior stamp exactly once with one labour posting.

## F13 (High, reduced from Medium) — Pledged refused fruit and pledged blocks are destroyed without lien release on live outlets

- **Where:** `perennial-blocks.ts#disposePerennialFruitLot:1257–1318` (no `lienSaleGuard`);
  `engine/postharvest.ts#processHarvestLot:500` (no lien guard); disposal routes
  `tools/registry/community.ts#disposeRefusedLotForDonation:226`,
  `tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing:39`,
  `tools/registry/market-channels.ts#disposeRefusedLotForForcedSale:209`; shared guard
  `engine/lender.ts#lienSaleGuard:844–849`. Contrast with `sellPerennialFruitLot:1182` and
  `removeBlock:1353` which do guard.
- **Caller chain:** `pledge_collateral` on a refused lot → `donate` / `process_harvest_lot` /
  forced-sale → `disposeRefusedLotFor*` → `disposePerennialFruitLot` → lot removed, 2,500¢
  `losses`/`cash`, pledge marker left with no asset.
- **Persisted before/after:** before, lot + pledge marker; after, lot gone, marker present, one posting.
- **Ledger/NAV effect:** lien holder's collateral destroyed; no cash to lender; outlets disagree about
  the same lien truth.
- **Evidence class:** source-verified.
- **Severity:** High (live path destroys pledged collateral). The prior free-laundering half of this
  finding is **resolved** by the paid-disposal routes listed above.
- **Exact fix:** at the top of `disposePerennialFruitLot` (after lot lookup/validation), call
  `const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id); if (!lien.allowed) return { ok:false, code:'SALE_REQUIRES_LIEN_RELEASE', data:{ lotId:lot.id, enablingTool:lien.enablingTool } };`
  and add the same guard to `processHarvestLot` before it consumes any lot. Keep
  `lienSaleGuard` as the single shared authority; do not duplicate the pledge logic.
- **Positive regression:** an unpledged `sample` lot still disposes for 2,500¢ at all three outlets.
- **Negative regression:** a pledged `sample` lot is refused by sale, donation, processing and forced
  sale with `SALE_REQUIRES_LIEN_RELEASE` and no inventory/cash change; after `pay_off_lien`, exactly
  one disposal posting occurs.

## F4 (Medium) — Bearing gate counts the establishment year as a full year

- **Where:** `perennial-blocks.ts#harvestBlock:980`, `#perennialBlockView:1552`, `#perennialPaybackAlerts:1112–1123`,
  `#backfillSkippedYears:1047`, `nextHarvestYearIndex:1596–1600`.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` → `age = yearIndex − establishedYearIndex + 1`.
- **Ledger/NAV effect:** a block established late in year 0 can bear at the start of year 3 (≈2 years + 1 day).
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** gate on elapsed time:
  `(clock.yearIndex − block.establishedYearIndex) × 365 + (clock.day − block.establishedDay) >= profile.bearingAgeYears × 365`
  (keep the same-day guard) and share one helper with view/status/backfill.
- **Positive regression:** establish day 365 year 0 → harvest day 1 year 3 is `NOT_BEARING`.
- **Negative regression:** establish day 1 year 0 → harvest day 1 year 3 still succeeds.

## F5 (Medium) — Published run horizon is the constant 1 year, ignoring the configured attempt horizon

- **Where:** `perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS:110`, `#perennialBlockView:1556–1557`,
  `observe-alerts.ts#perennialPaybackAlerts:1123`, `get_perennial_status` warning `registry/perennial-blocks.ts:669–687`.
- **Effect:** multi-year runs are told the horizon ends before bearing, so a viable block may be skipped.
- **Evidence class:** source-verified. **Severity:** Medium (advisory miscalibration, no posting).
- **Exact fix:** thread `horizonDays` into `perennialBlockView` and `perennialPaybackAlerts` (default 365),
  use `Math.ceil(horizonDays/365)` for `horizonYears`, and update the status warning text.
- **Positive regression:** 1,095-day run reports `horizonYears:3`, `bearsWithinHorizon:true`, no warning.
- **Negative regression:** 365-day run still reports 1 and bearsWithinHorizon false.

## F6 (Medium) — A skipped harvest leaves no persisted marker at the year boundary

- **Where:** `perennial-blocks.ts#recordBlockSkippedYear:854–896` (no caller), `#backfillSkippedYears:932–959`
  (called only from `harvestBlock:1036–1053`), harvest alert `perennialBlockAlerts:1771–1782`.
- **Effect:** the gap becomes history only at a later harvest; the block stays a full NAV asset with no
  carry cost in the skipped year.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** call `recordBlockSkippedYear` from a live year-boundary/Night hook for bearing blocks
  with no real record (or from the observation data path as a persisted side effect), keeping skipped
  rows out of the biennial mean and collision guard as-is.
- **Positive regression:** by day 1 of the next year a skipped bearing year has a `skipped` row and the
  biennial mean ignores it.
- **Negative regression:** a harvested year has no skip row; a later harvest does not duplicate it.

## F7 (Medium) — Block disease has no live writer, so orchard_replant spread never carries non-zero disease

- **Where:** `perennial-blocks.ts#recordBlockDiseasePressure:790–812` (no caller),
  `#orchardReplantSuccessorPressure:819–846`, `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1672`
  (`apple:'orchard_replant'`) and `#rotationPathogenPressure:1722`, removal writer `removeBlock:1402–1415`.
- **Effect:** removal always writes `diseasePressurePct:0`; the successor block is neutral; no in-season
  block-to-block spread path exists.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** add a live writer for `recordBlockDiseasePressure` (annual block-health Night pass or a
  scouting tool keyed to weather/host history), or remove the field/alert until a mechanism exists;
  keep `orchardReplantSuccessorPressure` as the only replant consumer and do not invent in-season spread.
- **Positive regression:** a block with 40% disease removes and the replant carries ≈25 pressure.
- **Negative regression:** a clean successor is exactly neutral; no neighbour infection is fabricated.

## F8 (Medium) — Thinning has no benefit when skipped; the 0.25 overload cap is unreachable for apple

- **Where:** `perennial-blocks.ts#thinFruit:566–609`, `#perennialBlockFactor:1484–1487`, `#establishBlock:454`.
- **Effect:** blocks start at load 65 and only `thinFruit` changes it; skipping the thin leaves 65 (no
  penalty) and legal load ≤100 gives at most `(100−65)×0.005 = 0.175 < 0.25`.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** give fruit set a state-derived spring load (e.g. `cropLoadPct = clamp(target × heavyYearFactor)`)
  so thinning is required to reach 65; and/or add a below-target survival penalty; or make
  `thin_perennial_fruit` recovery-only and suppress its alert when load ≤ target.
- **Positive regression:** a bearing year enters above target and thinning to 65 raises the harvest factor.
- **Negative regression:** a second thin in the same year is still rejected; below-target thinning never
  exceeds the target-load factor.

## F9 (Medium) — The 900 chill-hour requirement has no consumer

- **Where:** `perennial-blocks.ts#PERENNIAL_PROFILES.apple.chillHours:116` (only definition);
  `engine/chill-photoperiod.ts` serves annual vernalization only.
- **Effect:** a warm winter cannot reduce apple bearing; published profile requirement is inert.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** accumulate chill during dormancy from Night weather and fold a chill-shortfall term
  into `perennialBlockFactor`, or delete `chillHours` and stop advertising it.
- **Positive regression:** a short-chill winter lowers the harvest factor.
- **Negative regression:** a normal winter leaves the factor unchanged.

## F10 (Medium) — Refused fruit lots are carried in NAV at book value until paid disposal

- **Where:** `scoring.ts#collectRawSums:771–779` (sums every `lot.valueCents`); `perennial-blocks.ts#harvestBlock:1017–1080`,
  `#sellPerennialFruitLot:1179–1181`.
- **Effect:** a `sample` lot at 0.65 factor inflates both holding and forced (0.85 inventory) NAV
  until disposal removes it for 2,500¢.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** exclude or write down `FRUIT_REFUSED_GRADES` lots in the inventory NAV bucket
  (value at zero minus disposal cost), mirroring the compliance-liability bucket.
- **Positive regression:** after a `sample` harvest NAV excludes it; paid disposal only moves 2,500¢ cash.
- **Negative regression:** a `US No.2` lot is still carried at book and sells.

## F11 (Medium) — An advisory yield observation can evict a real harvest entry from the four-slot history

- **Where:** `perennial-blocks.ts#recordBlockYield:684` (`.slice(-MAX_BLOCK_YIELD_HISTORY)`);
  `#boundedYieldHistory:906–925` used only by skipped-year backfill.
- **Effect:** four real rows + one advisory → three real + one advisory; the biennial mean (which
  filters advisory rows) can change because a real year was evicted.
- **Evidence class:** source-verified. **Severity:** Medium.
- **Exact fix:** use `boundedYieldHistory` in `recordBlockYield` and extend its eviction order to
  skipped → advisory → oldest real; or store advisory observations in a separate field.
- **Positive regression:** four real years plus an advisory call keeps all four real rows.
- **Negative regression:** a fifth real harvest still evicts the oldest real row.

## F12 (Medium) — `sell_perennial_fruit` has no hand-written schema; advertised surface omits `lotId` and requires no lot argument

- **Where:** `tools/registry/perennial-blocks.ts:422–440` (no `inputSchema`);
  `docs/reference/tools/field-work-19.json#sell_perennial_fruit:105–169` (**committed-artifact**:
  advertises `lot_id`, no `required`); fallback `tools/registry.ts#fallbackInputSchema:434–465`;
  alias `tools/registry-types.ts#TOOL_ARG_ALIASES.lot_id:285`.
- **Effect:** a provider-visible call cannot name `lotId` from the advertised schema, and a no-argument
  call reaches the handler as `NO_SUCH_LOT` instead of a boundary validation error.
- **Evidence class:** source-verified; generated schema **committed-artifact**. **Severity:** Medium.
- **Exact fix:** add a closed `inputSchema` with `lotId`/`lot_id` in an `anyOf` required branch and
  `additionalProperties:false`, matching the handler; bump `TOOL_SCHEMA_VERSION` and regenerate shards.
- **Positive regression:** `{lotId}` and `{lot_id}` both pass validation and sell.
- **Negative regression:** a no-argument call is a validation error and an unrelated key is rejected.

## F14 (Low) — The block-aware frost harvest gate has no caller, and block harvest has no frost gate

- **Where:** `water-operations.ts#frostHarvestGateForField:810–842` (no caller in `src/farmbench`);
  `harvest_perennial_block` handler `registry/perennial-blocks.ts:390–419`.
- **Effect:** a block harvest on a frost day proceeds without the quality-risk/override disclosure that
  annual stands receive.
- **Evidence class:** source-verified. **Severity:** Low (dead helper, not invented damage).
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, override)` from the harvest handler
  and propagate its `qualityRisk`/warnings, or delete the dead wrapper if block harvest is deliberately ungated.
- **Positive regression:** a forecast-frost block harvest returns the gate warning/override requirement.
- **Negative regression:** a warm day remains ungated.

## F15 (Low) — Observation gaps: block view omits history/training/chill; status returns an alert count; `nextOpenDay` wrong while a wrap window is open; lien refusal omits its enabling tool

- **Where:** `perennial-blocks.ts#perennialBlockView:1524–1602`, `#nextWindowOpen:1634–1645`,
  thin/harvest alert conditions `:1702–1717,1771–1782`, lien refusal `:1183`;
  `registry/perennial-blocks.ts#get_perennial_status:698`.
- **Effect:** an agent cannot see `yieldHistory`, training system or chill; cannot list alert ids/deadlines
  from status; gets a misleading `nextOpenDay` inside a wrap window; and a liened sale does not name
  `pay_off_lien` even though removal does.
- **Evidence class:** source-verified. **Severity:** Low.
- **Exact fix:** add `yieldHistory`, `trainingSystem`, `chillHours` to the view; return alert rows/ids
  from status; make `nextWindowOpen` return the current day/null while a wrap window is open; gate
  thin advice by `inWindow`; include `enablingTool` on the lien refusal.
- **Positive regression:** an in-window block shows `nextOpenDay:null`, status lists `perennial:thin:F-001`,
  a liened sale names `pay_off_lien`.
- **Negative regression:** an out-of-window block still shows day 100; an unpledged sale posts unchanged.

---

## Regression pair index

| Id | Scenario | Expected after fixes |
|---|---|---|
| N1 | skip prune + overload bearing block | ×0.85 and overload persist to harvest; prune/thin alerts remain actionable |
| N2 | `plant_crop` with `apple` or juvenile harvest | catalog rejection / `NOT_BEARING`; no invented crop id or lot |
| N3 | Night cold below −2 °C | live provisional hardiness entry and disclosure verified; no fabricated injury beyond the gate |
| N4 | bearing year with no harvest | no lot; skip marker by next year; block remains consequential |
| N5 | diseased block → replant | replant succession carries pressure; no in-season spread |
| N6 | care stamps/history/wear across rollover | no silent reset; next-year factor and NAV reflect persisted state |
| N7 | relabel/sell liened low-grade lot, remove block | `FRUIT_REFUSED_GRADES`, `FRUIT_INSTANT_SALE_ONLY`, lien gate, paid disposal once, salvage at resale only |
| P1 | prune, thin to target, harvest | one lot at published grade, bounded paid care |
| P2 | lien clear → sell → remove | one cash posting, one structure release, residual history |
| P3 | `get_perennial_status` before commitment | horizon warning prevents a fake in-year sale |
