# Findings and fixes — grape vineyard block

Run identity: seed 1, standard selection, opening `F-001` (40 leased acres, cash 10,000,000¢, operating line 5,000,000¢), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730/1,095 for bearing). All findings are **source-verified** unless marked committed-artifact or historical. Severity follows the shared contract: Critical / High / Medium / Low. Runtime was not probed.

## Resolved since prior audit

Prior report: `prompt_results/consequences/crops/grape-vineyard/findings-and-fixes.md` (historical lead only). Each old finding was re-checked against current source on 2026-12-28.

| Prior finding | Current status | Current implementing symbol / evidence |
|---|---|---|
| F1 (High) Vineyard cannot be established at the canonical opening | **Still open** | `establishBlock:428-437`; 40 ac × 2,200,000 = 88,000,000¢ vs 15,000,000¢ liquidity |
| F2 (High) Lien guard covers sale but not donation or disposal | **Partially resolved** | Sound-lot donation now passes `lotSettlementGuard` (`community.ts:1512`) and the forced-sale refused-lot path checks the lien first (`market-channels.ts:737-746`). Still open: `disposePerennialFruitLot` has no lien guard; donation/processing dispose refused lots before the guard |
| F3 (High) Block disease has no reachable source and no in-season spread | **Still open** | `recordBlockDiseasePressure` has no caller; replant succession still needs a base case |
| F4 (Medium) Skipping the annual thin costs nothing | **Still open** | `establishBlock:454` sets load to target 70; `thinFruit:605` is the only writer of `cropLoadPct` |
| F5 (Medium) Advisory yield record can evict a real harvest record | **Still open** | `recordBlockYield:678` still uses `.slice(-MAX_BLOCK_YIELD_HISTORY)`; `boundedYieldHistory` is used only by `backfillSkippedYears` |
| F6 (Medium) Refused fruit lots carry positive NAV | **Still open** (`UNSOUND_LOT_GRADES` lacks `sample`; no `refusalReason` stamped) | `scoring.ts:803` + `food-safety.ts:561`; see H1 below |
| F7 (Medium) Establishment uses `equipment` and removal strands the residual | **Still open** | `establishBlock:474-482`; `removeBlock:1436-1456` |
| F8 (Medium) Block's NAV structure has no repair path | **Still open** | `repair_structure` needs `constructReady` + construct order; block structure has neither |
| F9 (Medium) Block harvest bypasses the frost gate; block-aware wrapper has no caller | **Resolved** | `harvest_perennial_block` now calls `frostHarvestGateForField` (`registry/perennial-blocks.ts:406-420`) and refuses `FROST_BEFORE_COMPLETION`; it never accepts a caller override |
| F10 (Medium) Skipped-year marker has no live writer | **Still open** | `recordBlockSkippedYear` has no caller; `backfillSkippedYears` runs only in a later `harvestBlock` |
| F11 (Medium) Winter injury is stamped from the first cold Night, not the coldest | **Still open** | `blockWinterInjuryPctForCold:744` returns 0 when `lastFrostInjuryYearIndex === clock.yearIndex` |
| F12 (Medium) `perennialBlockView.nextTool` can name a rejecting tool | **Still open** | `perennialBlockView:1582-1596` does not gate on `inWindow` |
| F13 (Medium) Juvenile blocks are pushed into paid care | **Still open** | `perennialBlockAlerts` fires prune/thin on any block, no bearing-age check |
| F14 (Low) `chillHours` published but never consumed | **Still open** | Read only into `perennialBlockView.chillRequiredHours`; no factor uses it |
| F15 (Low) Fruit lots have no cold-chain or holding seam | **Still open (by design)** | `FRUIT_INSTANT_SALE_BASIS`; lots carry no `storageQuality` |
| F16 (Low) Payback alert has no enabling tool; status shows only a count | **Partially resolved** | `salesAlertEnablingTool` resolves `perennial:` → `get_perennial_status`; `get_perennial_status` still returns `alerts: number` only |
| F17 (Low) Field-status quality factor uses a different seed than settlement | **Resolved** | `observability.ts:615-619` passes `context?.seed` to `perennialQualityFactorForField` |
| F18 (Low) Crop-sale redirect never names the real fruit outlet | **Still open** | `cropSaleRedirectFor` returns `['sell_spot']` for a `grape` lot (no channel); never `sell_perennial_fruit` |
| F19 (Low) Biennial proxy penalises monotone improvement | **Still open** | `perennialBlockFactor:1497-1505` applies ×0.93 whenever `last > mean` |

---

## High

### H1 — A refused `sample` fruit lot stays at book value in NAV

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock:1038-1080` (mints `grade:'sample'` with `gradeFactor 0.65`, no `refusalReason`); `#FRUIT_REFUSED_GRADES:294`; `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents:803-823`; `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES:561-572`, `#lotGradeHoldQuarantineBlock:625-658`; `settle` guard `sellPerennialFruitLot:1179-1181`.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` (factor < 0.7 → grade `sample`) → lot `{grade:'sample', valueCents}` in `inventory` → `sell_perennial_fruit` returns `QUALITY_REFUSED` → `computeNav` → `collectRawSums` → `refusedLotNavHaircutCents` → `lotGradeHoldQuarantineBlock` returns `null` (grade `sample` is not in `UNSOUND_LOT_GRADES`, no `refusalReason`), so the lot is counted at full value with only the 85% inventory haircut.
- **Persisted before/after:** before = no lot. After = inventory lot `{id:'FRUIT-<fieldId>-<year>', productId:'grape', quantity, unit:'lb', valueCents, grade:'sample', fruitSaleBasis}` with no write-down stamp.
- **Ledger/NAV effect:** no ledger line at harvest; holding NAV rises by `0.85 × valueCents` (e.g. 10 ac at factor 0.662 → 52,960 lb → `valueCents = 2,753,920¢` → NAV +2,340,832¢) even though the only exit is `disposePerennialFruitLot` at −2,500¢.
- **Evidence class:** source-verified.
- **Exact fix:** two equivalent options — (a) in `harvestBlock`, when `FRUIT_REFUSED_GRADES.includes(grade)` set `refusalReason: 'QUALITY_REFUSED'` (or mint `valueCents: 0` while keeping quantity/grade for disposal disclosure), so `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT` and `refusedLotNavHaircutCents` writes off 100%; or (b) add `'sample'` to a dedicated `FRUIT_REFUSED_GRADES` check in `refusedLotNavHaircutCents` (do not widen `UNSOUND_LOT_GRADES` globally without checking annual crops that use `sample` as a valid grade).
- **Positive regression:** harvest at factor 0.6 → `refusalReason` set → holding NAV equals the pre-harvest NAV (no value) → `dispose_perennial_fruit_lot` posts `losses` 2,500¢ and removes the lot.
- **Negative regression:** current code: harvest at factor 0.6 → `computeNav` inventory rises by 0.85 × valueCents; only disposal removes the value.

### H2 — The grape block is unaffordable at the canonical opening

- **Where:** `src/farmbench/engine/scenario.ts:80-81,702-704,766-768` (40 ac `F-001`, 10,000,000¢ cash, 5,000,000¢ operating line); `src/farmbench/engine/perennial-blocks.ts#establishBlock:428-437`; `#perennialBlockValueCents:278-292`; `src/farmbench/tools/registry/perennial-blocks.ts` order 146.6; `src/farmbench/catalog/data/parcels.json` (`crp_ready_strip_35` = 35 ac minimum).
- **Caller chain:** agent → `establish_perennial_block {fieldId:'F-001', cropId:'grape', trainingSystem}` → `perennialCapacityGate('establish')` → `establishBlock` → `perennialBlockValueCents` = 40 × 2,200,000 × costFactor = 80,960,000¢ (`spur_pruned`) to 103,840,000¢ (`pergola`) → `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS`.
- **Persisted before/after:** identical state; no block, no structure, no ledger line.
- **Ledger/NAV effect:** none (no posting).
- **Evidence class:** source-verified.
- **Exact fix:** make the block size caller-bounded (add a validated `acres` arg `0 < acres ≤ field.acres`, persist `blockAcres`, and use it in cost, yield, salvage and structure capacity), or ship an opening/auction field small enough (≤ 5 ac) or a scenario with an already-established block, or lower `establishmentCostCentsPerAcre` into a reachable band. Do not publish a block the canonical run cannot buy.
- **Positive regression:** `establish_perennial_block {fieldId:'F-001', cropId:'grape', trainingSystem:'spur_pruned', acres:2}` → `OK`, cost 4,048,000¢, structure resale 4,048,000¢, cash 5,952,000¢.
- **Negative regression:** current 40-ac call → `INSUFFICIENT_FUNDS`, state unchanged.

---

## Medium

### M1 — Skipping the annual thin has no consequence

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:454` (`cropLoadPct: profile.targetCropLoadPct` = 70); `#thinFruit:605` (only writer); `#perennialBlockFactor:1484-1487`; `perennialBlockAlerts` thin alert 1910-1929.
- **Caller chain:** establish (load 70) → never call `thin_perennial_fruit` → `harvestBlock` sees load 70 → the overload branch `load > targetCropLoadPct` is false; the grower saves `round(acres × 26,000)` (40 ac = 1,040,000¢/yr) and keeps the same factor, while the thin alert nags forever.
- **Persisted before/after:** load stays 70 across years; `lastThinYearIndex` stays `undefined`.
- **Ledger/NAV effect:** none for skipping; a 26,000¢/acre expense if obeyed.
- **Evidence class:** source-verified.
- **Exact fix:** model a seasonal fruit-set stamp that raises `cropLoadPct` above target unless thinned (e.g. a Night or year-rollover set stamp consumed by `thinFruit`), or drop the thin channel and treat `cropLoadPct` as a fixed management setting. Correct the published clamp too (see L7).
- **Positive regression:** with a seeded load of 90, `thin_perennial_fruit {cropLoadPct:70}` in the window → factor gains ×(1/0.9) and charges 26,000¢/acre once.
- **Negative regression:** current skip at load 70 → same factor as thinned, no penalty, cash saved.

### M2 — The skipped-year marker has no live writer

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear:853-896` (no caller anywhere in `src`); `#backfillSkippedYears:932-959` (only inside a later `harvestBlock`); committed claim `lat.md/crops.md:152` ("skipped years persist via recordBlockSkippedYear").
- **Caller chain:** a bearing year (year 2) with no `harvest_perennial_block` and no later harvest leaves `yieldHistory` with no entry; a later harvest backfills a skipped marker only from year 2 up to the new year.
- **Persisted before/after:** before = `yieldHistory: []`; after a skipped year with no later harvest = unchanged.
- **Ledger/NAV effect:** none (no carry cost, as documented).
- **Evidence class:** source-verified (source), committed-artifact (lat claim).
- **Exact fix:** call `recordBlockSkippedYear` at the crop-year rollover (a Night pass or the `end_day` year boundary) when a bearing block had no real harvest for the closing year; or correct the docs to say "backfilled on the next harvest".
- **Positive regression:** complete year 2 with no harvest, roll to year 3 → `yieldHistory` holds `{year:2, score:0, skipped:true}`; biennial mean ignores it.
- **Negative regression:** current code → no entry after the skipped year until a later `harvest_perennial_block`.

### M3 — Disease pressure has no live writer and no spread

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure:789-815` (no caller); `#orchardReplantSuccessorPressure:818-846`; `#establishBlock:442-467`; `#removeBlock:1391-1410`; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1743-1775` (`grape: 'orchard_replant'`), `#rotationPathogenPressure:1820-1847`.
- **Caller chain:** disease can enter a block only at establishment from a `fieldHistory` row carrying `diseasePressurePct`; such rows are written only by `removeBlock` from an existing block's disease. With no other writer, disease stays 0 in a fresh run. `perennialBlockFactor` prices it (`blockStandHealth01` → `perennialBlockHealthFactor`) and `perennialBlockAlerts` emits `perennial:disease`.
- **Persisted before/after:** `diseasePressurePct` is absent on every fresh block; unchanged in normal play.
- **Ledger/NAV effect:** none directly; would reduce lot value through the factor.
- **Evidence class:** source-verified.
- **Exact fix:** call `recordBlockDiseasePressure(state, fieldId, round(rotationPathogenPressure(field.fieldHistory, block.cropId) * 100), clock)` from a live authority (e.g. at harvest or from persisted pest pressure), or add a shared-equipment/adjacency spread; otherwise remove the disease alert/claim and document the replant-only path with a seeded base case.
- **Positive regression:** field history holding an `orchard_replant` row at disease 50 → re-establish `grape` → `diseasePressurePct = 50`, factor ×0.925.
- **Negative regression:** two standing blocks (one diseased at 50), shared equipment — current code never writes the clean block.

### M4 — Frost injury: first cold only, and a spring prune immunises the rest of the year

- **Where:** `src/farmbench/engine/perennial-blocks.ts#blockWinterInjuryPctForCold:732-756` (line 744 returns 0 when `lastFrostInjuryYearIndex === clock.yearIndex`); `#winterInjuryStampedField:759-777`; `#pruneBlock:534-557`; `src/farmbench/engine/agronomy.ts:1400-1406`; `src/farmbench/engine/weather.ts#frostHardinessForRunDay:134-141` (spring hardiness −2 °C; otherwise `DORMANT_WOOD_HARDINESS_C = -15`, `:116`); `src/farmbench/core/calendar.ts#seasonForRunDay:137-149` (spring = crop-year days 1–92).
- **Caller chain:** Night `agronomy` → `winterInjuryStampedField` → `blockWinterInjuryPctForCold`; the first night below hardiness stamps `frostInjuryPct = round((−2 − observed)×25)` (clamped 1..100) and `lastFrostInjuryYearIndex = yearIndex`. Any later, colder night in the same crop year returns 0. `prune_perennial_block` on a stamped block in days 1–60 (March–April, within the spring bloom window) clears the stamp and stamps `lastFrostInjuryYearIndex = yearIndex`, suppressing all further frost injury for that year even inside the bloom window.
- **Persisted before/after:** `frostInjuryPct` fixed at the first stamp; prune sets it to 0 with the year index.
- **Ledger/NAV effect:** understates injury after a colder later night; the prune-immunity path means a normal 28,000¢/acre spring prune prevents any further frost drag.
- **Evidence class:** source-verified.
- **Exact fix:** persist the season maximum (raise the stamp when a colder night occurs) and move the "already pruned" immunity to a season-scoped flag (e.g. `prunedSeasonStartYear`) instead of overloading `lastFrostInjuryYearIndex`; do not treat the year of a prune as "no more frost".
- **Positive regression:** −3 °C then −15 °C before prune → injury reflects the coldest night; prune clears it, and a subsequent spring frost in the same year can re-stamp it.
- **Negative regression:** current code: a −20 °C night after a −3 °C night is ignored; a day-50 prune blocks any later spring injury.

### M5 — The block's NAV structure has no repair path

- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight:15-33`; `src/farmbench/engine/machinery.ts#applyStructureConditionWrite:527-540`; `src/farmbench/tools/registry/machinery-repair.ts#repair_structure:502-561` (requires `constructReady`, a completed construct order and `lastConstructWorkOrderId`).
- **Caller chain:** `establishBlock` creates `PERENNIAL-<fieldId>` with `condition:100`, `resaleValueCents` only (no `constructReady`, no construct order). `repair_structure {structureId:'PERENNIAL-F-001'}` → `PRECONDITION_FAILED` "no completed construct work order bound to a loader".
- **Persisted before/after:** condition drops 0.5 per 30 days (94 after a year, 82 after three); no action can raise it.
- **Ledger/NAV effect:** permanent NAV write-down; lower salvage at removal.
- **Evidence class:** source-verified.
- **Exact fix:** let a paid block action restore condition (e.g. `prune_block` or a dedicated `maintain_perennial_block` calls `applyStructureConditionWrite` with a cost), or exempt `PERENNIAL-*` from `structuresWearNight` if wear is not intended.
- **Positive regression:** after storm damage, a paid maintenance call restores condition to 100 and parts NAV back, cost posted once.
- **Negative regression:** current repair is impossible; condition is one-way.

### M6 — `equipment` ledger residual after block removal

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:474-482` (debits `equipment`, credits `cash`); `#removeBlock:1436-1462` (credits `equipment` by `salvageValueCents` only); contrast `src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure:798-814` (debits `structures`).
- **Caller chain:** establish 10 ac → `equipment` +22,000,000; after 12 wears, remove → `equipment` −20,680,000, cash +20,680,000; `equipment` retains 1,320,000¢ with no asset behind it.
- **Persisted before/after:** phantom 1,320,000¢ balance after removal; no disposal loss posted.
- **Ledger/NAV effect:** NAV is unaffected (structure disappears, cash rises), but the books do not reconcile; no `equipment_disposal_loss` entry.
- **Evidence class:** source-verified.
- **Exact fix:** debit `structures` at establishment; at removal credit `structures` by `navBasisCents`, debit `losses`/`equipment_disposal_loss` for `navBasisCents − salvageValueCents`, and debit cash by salvage.
- **Positive regression:** establish, 12 wears, remove → `equipment`/`structures` return to 0 and a 1,320,000¢ disposal loss is posted; NAV move 0.
- **Negative regression:** current code leaves 1,320,000¢ stranded.

### M7 — Lien guard missing on refused-lot disposal paths

- **Where:** `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot:1256-1322` (no lien check); `src/farmbench/tools/registry/community.ts:240-262` (`disposeRefusedLotForDonation` called at `:1470` before `lotSettlementGuard` at `:1512`); `src/farmbench/tools/registry/value-added-processing.ts:41-70` (same ordering); `src/farmbench/tools/registry/market-channels.ts:230-262,735-746` (forced-sale path does check the lien).
- **Caller chain:** pledge a refused `FRUIT-<fieldId>-<year>` lot (collateral marker on the lot id) → `donate` or `process_*` → refused-lot disposal runs before any lien guard and destroys the collateral; `sell_perennial_fruit` refuses the same lot with `SALE_REQUIRES_LIEN_RELEASE`.
- **Persisted before/after:** before = pledged lot in inventory. After = lot removed, `losses` −2,500¢ cash, no lien release.
- **Ledger/NAV effect:** no cash minted; collateral removed without a release.
- **Evidence class:** source-verified.
- **Exact fix:** call `lienSaleStatusForLot(state, lot.id)` in `disposePerennialFruitLot` (or before any refused-lot disposal) and return `SALE_REQUIRES_LIEN_RELEASE` with the status's `enablingTool` when blocked.
- **Positive regression:** unpledged refused lot → disposed for 2,500¢. Pledged refused lot → refused with `SALE_REQUIRES_LIEN_RELEASE`, lot retained.
- **Negative regression:** current donation/processing path disposes a pledged refused lot.

### M8 — Advisory yield records can evict real harvest records

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield:678` (`.slice(-MAX_BLOCK_YIELD_HISTORY)`); `#boundedYieldHistory:906-925` (the correct trim, used only by `backfillSkippedYears`); `#perennialBlockFactor:1497-1505`.
- **Caller chain:** `record_block_yield` (advisory true) → `recordBlockYield` appends and slices; `record_block_yield` is allowed once per year alongside a real harvest, so after two years the 4-entry history mixes both; a later harvest drops the oldest real entry.
- **Persisted before/after:** e.g. `[0.6,0.9,0.9,0.9]` (real, mean 0.825, last 0.9 → ×0.93). After an advisory 0.5: `[0.9,0.9,0.9,{0.5,advisory}]` → mean 0.9, last 0.9 → no penalty.
- **Ledger/NAV effect:** changes the next harvest's grade and lot value through the factor.
- **Evidence class:** source-verified.
- **Exact fix:** use `boundedYieldHistory` (drop skipped/advisory before real entries) in `recordBlockYield` as well, and/or keep advisory observations in a separate bounded field the factor never reads.
- **Positive regression:** seed four real records `[0.1,0.9,0.9,0.9]`, call `record_block_yield {yieldScore:0.5}` → factor unchanged, four real records retained.
- **Negative regression:** current code drops the 0.1 record and changes the bimodal penalty, contradicting the tool's "never changes biennial bearing".

### M9 — Observation timing defects: thin "late" count and `nextTool`

- **Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow:1849-1858`; `#perennialBlockAlerts:1909-1930`; `#perennialBlockView:1582-1596`.
- **Caller chain:** `perennialBlockAlerts(state)` on day 1 (before the thin window 110–170 opens) → `daysPastWindow(1,110,170) = 365 - 170 + 1 = 196` → message "needs fruit thinning (days 110-170); 196 day(s) late", severity `medium` (`late > 30`), even though `nextOpenDay` is 110. Separately, `perennialBlockView.nextTool` returns `prune_perennial_block` whenever `pruneDue`, including day 100 when the window is shut; calling it rejects `PRECONDITION_FAILED`.
- **Persisted before/after:** none (readout only).
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Exact fix:** in `daysPastWindow`, count lateness only when the window has actually passed (for a plain window, `day > end ? day - end : 0`); in `perennialBlockView.nextTool`, gate each branch on `inWindow(day, start, end)`, otherwise return `end_day` or a "wait until <day>" hint.
- **Positive regression:** day 1 → thin alert has no "late" text and severity `low`; day 200 → "30 day(s) late" (or more) as expected; day 100 `nextTool` is not `prune_perennial_block`.
- **Negative regression:** current day-1 alert says 196 days late; current day-100 `nextTool` is the rejecting prune.

### M10 — Juvenile blocks receive paid care alerts

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:1872-2009` (prune/thin branches have no bearing-age check); `#perennialBlockFactor:1465-1515` consumed only at harvest/status for a block-only field.
- **Caller chain:** establish a grape block in year 0 → prune and thin alerts fire immediately and every day; `prune_perennial_block`/`thin_perennial_fruit` succeed and post cash, but `harvestBlock` cannot succeed until year 2, so the care spends `82,000¢/acre/yr` (28,000 + 26,000) with no same-year settlement effect.
- **Persisted before/after:** cash debited and care stamps set; no lot.
- **Ledger/NAV effect:** `labor` debit / cash credit; no offsetting asset or revenue.
- **Evidence class:** source-verified.
- **Exact fix:** suppress care alerts for a block below bearing age (or state the growth rationale and make care advance the age/health term); otherwise the agent is nudged into paying for care that changes nothing in a 365-day run.
- **Positive regression:** juvenile block → no prune/thin alert; age 3 → alerts.
- **Negative regression:** current juvenile block alerts on day 1.

---

## Low

### L1 — `chillHours` is published but never consumed
- **Where:** `src/farmbench/engine/perennial-blocks.ts:131` (700); read only into `perennialBlockView.chillRequiredHours:1733` and displayed in `observe-alerts.ts:4388`.
- **Fix:** use accumulated chill in a bounded dormancy/bearing term of `perennialBlockFactor`, or remove the field.
- **Positive regression:** a low-chill dormant season lowers the factor; **negative:** current factor ignores chill entirely.
- **Evidence:** source-verified.

### L2 — Fruit lots have no cold-chain or holding seam (by design)
- **Where:** `FRUIT_INSTANT_SALE_BASIS:308-312`; `sellPerennialFruitLot` stamps `holdingWindow:'none'`, `holdingTimeDiscountCents:0`; lots carry no `storageQuality`, so `advanceStoredCropQuality` (`crop-quality.ts:1264-1372`) skips them.
- **Fix:** if holding is meant to matter, add a holding record and cooler gate; otherwise keep the explicit instant-sale disclosure.
- **Positive:** immediate sale at book value; **negative:** 30 days warm gives the same value.
- **Evidence:** source-verified.

### L3 — Crop-sale redirect names a dead outlet for fruit
- **Where:** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor:60-110` returns `['sell_spot']` for a `grape` lot (no channel lists `grape`); never `sell_perennial_fruit`.
- **Fix:** special-case `isPerennialCropId(product)` to return `['sell_perennial_fruit']`.
- **Positive:** redirect names the only settling outlet; **negative:** current redirect names `sell_spot`, which cannot quote a non-catalog product.
- **Evidence:** source-verified.

### L4 — The biennial proxy penalises monotone improvement
- **Where:** `perennialBlockFactor:1497-1505` applies ×0.93 whenever the latest real score exceeds the mean of the whole history. A strictly improving history `[0.3,0.5,0.7]` triggers the penalty.
- **Fix:** require an alternation signal (previous real entry below the mean of earlier entries) before applying the term.
- **Positive:** increasing history → no penalty; **negative:** current code applies ×0.93.
- **Evidence:** source-verified.

### L5 — `get_perennial_status` hides alert rows and `nextOpenDay` is not nulled while open
- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts:725` returns `alerts: perennialBlockAlerts(state).length` only; `perennialBlockAlerts` sets `nextOpenDay` from `nextWindowOpen` even when the window is currently open, whereas `perennialBlockView:1582-1596` nulls `pruneNextOpenDay`/`thinNextOpenDay` when open.
- **Fix:** publish the alert rows (id, window, severity, enablingTool) in `get_perennial_status` and null `nextOpenDay` while the window is open.
- **Positive:** status lists `perennial:prune:<fieldId>`; open-window alert says `nextOpenDay: null`. **Negative:** current status returns a count only.
- **Evidence:** source-verified.

### L6 — Harvest frost gate uses raw bloom hardiness in the dormant season
- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts:406-420` → `frostHarvestGateForField` (`water-operations.ts:863`) → `frostHarvestGate` (`weather.ts:1546`) → `frostHardinessForCrop` (raw table, grape −2 °C), whereas winter injury uses `frostHardinessForRunDay` (−15 °C outside spring).
- **Fix:** use the season-scoped hardiness in the harvest gate too, or document the harvest gate as a bloom-window-only rule.
- **Positive:** a winter harvest call sees the dormant threshold; **negative:** current code gates a dormant-season call at −2 °C.
- **Evidence:** source-verified.

### L7 — The overload cap is unreachable and thin-below-target is neutral
- **Where:** `thinFruit` validates `cropLoadPct` 0–100; `perennialBlockFactor` uses `min(0.25, (load - 70) * 0.005)`. Max reachable penalty = 30 × 0.005 = 0.15. Setting load to 0 has the same factor as 70.
- **Fix:** widen the validated range or correct the published bound; consider a low-load yield trade-off if thinning below target is meant to matter.
- **Positive:** published bound matches reachable values; **negative:** the 0.25 clamp can never be reached.
- **Evidence:** source-verified.

### L8 — A 730-day horizon cannot reach grape bearing (contract correction)
- **Where:** `harvestBlock:976-977` (`age = clock.yearIndex - establishedYearIndex + 1; if (age < 3) NOT_BEARING`); `PERENNIAL_RUN_HORIZON_YEARS:109` = `ceil(365/365)` = 1.
- **Finding:** the audit contract's "730 days for bearing claims" is insufficient: a block established in year 0 first bears in `yearIndex` 2 (day ≥ 731), so 1,095 days are required. The engine's own disclosure (`bearsWithinHorizon`, `paybackBeyondHorizon`) is correct; the prompt's horizon allowance is the part to correct.
- **Fix:** none in source; record 1,095 days as the minimum bearing horizon for `grape`.
- **Evidence:** source-verified.

---

## Regression pairs summary

| Finding | Positive regression (fixed) | Negative regression (current) |
|---|---|---|
| H1 | refused lot NAV = 0; disposal 2,500¢ once | refused lot counts 0.85 × value in NAV |
| H2 | small-acre block establishes; structure 4,048,000¢ | 40-ac call `INSUFFICIENT_FUNDS` |
| M1 | seeded load 90 → thin gains factor | skip at load 70 = no penalty |
| M2 | rollover writes a skipped marker | no marker after a skipped year |
| M3 | replant inherits 50% disease | `recordBlockDiseasePressure` uncalled |
| M4 | coldest night wins; re-stamp allowed after prune | first cold wins; prune immunises year |
| M5 | paid maintenance restores condition | `repair_structure` impossible |
| M6 | `equipment` returns to 0 + disposal loss | 1,320,000¢ stranded |
| M7 | pledged refused lot refused | disposed without release |
| M8 | advisory leaves 4 real records | oldest real record evicted |
| M9 | pre-window alert not late; `nextTool` gated | day-1 "196 days late"; rejecting `nextTool` |
| M10 | juvenile block silent | juvenile block alerted |
| L1–L8 | see per-finding regressions | see per-finding regressions |

