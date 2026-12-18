# Findings and fixes — peach orchard block (`20-peach-orchard`)

Severity per the shared consequence contract: **Critical** = state corruption, harness
crash, cash mint or core-loop blocker; **High** = major missing consequence, exploitable
bypass, material compliance/valuation failure; **Medium** = partial mechanic, hidden
state or material agent friction; **Low** = localized schema/document/helper drift.
Every finding below is **source-verified** against current `src/farmbench/**`; none was
runtime-probed. No source file was modified by this audit.

## Resolved since prior audit

Prior reports are historical leads only (`prompt_results/consequences/crops/peach-orchard/`
and sibling entity-readiness folders). Their old ids F1–F4 and P1–P20 were re-derived
from current source, not trusted.

| Old id | Historical claim | Current status |
|---|---|---|
| F1 | No in-horizon monetisation | **Still open** → P1 plus the 3-year bearing gate (§2, §8). |
| F2 | Disease only via replant succession | **Still open and worse** → P4: even succession cannot start. |
| F3 | `chillHours` unused | **Still open** → P14. |
| F4 | No cold chain for fruit | **Still open by design** → documented gap in gate 8; no mechanic invented. |
| P20 | Payback alert names no enabling tool | **RESOLVED.** `observe-alerts.ts#perennialPaybackAlerts` now ends with `finalizeAlert(noticeEnablingTool(alert))`; `noticeEnablingTool` → `salesAlertEnablingTool` returns `get_perennial_status` for `perennial:*` ids (`:4587-4592`); `finalizeAlert` validates and attaches it (`:4652-4672`). Implementing symbols: `noticeEnablingTool`, `salesAlertEnablingTool`, `finalizeAlert`. |
| Prior correction | Old claim that skipped years persist via `recordBlockSkippedYear` | Confirmed accurate: the function has **no live caller**; backfill occurs only in a later `harvestBlock` → P8. |
| P1–P19 | — | **All still open** in current source; re-verified below with current symbols. |

One premise changed rather than resolved: structure wear **is** live
(`finance/structure-wear-night.ts#structuresWearNight` → `machinery.ts#applyStructureConditionWrite`),
so the "no wear" part of old P13 is obsolete; the unposted disposal basis remains (P13).

## Critical

None. No source-verified state corruption, harness crash or cash-mint path exists on the
peach chain; every posting is balanced and every duplicate is guard-rejected.

## High

### P1 (High) — A peach block cannot be established on the canonical opening

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (40 ×
  1,500,000 = 60,000,000¢) and `#establishBlock` (`INSUFFICIENT_FUNDS` at `:436-438`);
  `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (10,000,000¢), field `F-001`
  `acres: 40`; `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`.
- **Caller chain:** dispatcher → `establish_perennial_block` → `perennialCapacityGate` →
  `establishBlock` → `perennialBlockValueCents`.
- **Persisted before/after:** before no `perennialBlock`, no `PERENNIAL-F-001`, no
  posting; refusal leaves state byte-identical.
- **Ledger/NAV effect:** none on refusal; on a funded fixture, `equipment +60,000,000¢`,
  `cash −60,000,000¢`, NAV unchanged.
- **Evidence class:** source-verified.
- **Exact fix:** add a bounded `acres` argument (`1 ≤ acres ≤ field.acres`) to
  `establish_perennial_block` and thread it into `establishBlock` for cost, structure
  `capacity` and resale; or seed an orchard-capable opening scenario with ≥
  `perennialBlockValueCents` cash. Keep the `get_perennial_profiles` disclosure.
- **Negative regression:** `establish_perennial_block {fieldId:'F-001',cropId:'peach',
  trainingSystem:'open_center'}` on the standard opening → `INSUFFICIENT_FUNDS`; assert
  no block, no structure, cash 10,000,000¢, ledger posting count unchanged.
- **Positive regression:** funded fixture at 60,000,000¢ → `OK`; assert
  `cropId:'peach'`, `cropLoadPct 60`, empty `yieldHistory`, structure condition 100 /
  resale 60,000,000¢, one balanced posting, holding NAV unchanged to the cent.

### P2 (High) — A refused-grade fruit lot is still carried at full book value in NAV

- **Where:** `engine/scoring.ts#collectRawSums` (`:766-773` sums raw `lot.valueCents`);
  `engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES` (`:295`) and `#sellPerennialFruitLot`
  (`QUALITY_REFUSED` at `:1179-1181`).
- **Caller chain:** `harvestBlock` mints a `sample` lot → `computeNav`/`forcedLiquidationNav`
  count it → `sell_perennial_fruit` refuses it → only 2,500¢ disposal exits.
- **Persisted before/after:** lot persists at `valueCents` after refusal; disposal removes
  it and posts `losses 2,500¢`.
- **Ledger/NAV effect:** refused 368,400 lb peach lot at 11,973,000¢ inflates holding
  NAV by 11,973,000¢ and forced NAV by ≈10,177,050¢ at the 0.85 inventory haircut;
  realizable value is zero at every outlet.
- **Evidence class:** source-verified.
- **Exact fix:** add `perennialLotNavValueCents(lot)` in `perennial-blocks.ts` returning 0
  when `FRUIT_REFUSED_GRADES.includes(lot.grade ?? '')`, else `lot.valueCents`; use it in
  `collectRawSums` (both bases) while leaving the lot's book value on inventory for
  provenance.
- **Negative regression:** `sample` peach lot in inventory →
  `computeNav(...).inventory` excludes it; `sell_perennial_fruit` → `QUALITY_REFUSED`;
  `donate`/forced-sale → 2,500¢ disposal, no revenue.
- **Positive regression:** US No. 1 lot at 27,090,000¢ → counted fully and sold once for
  27,090,000¢ cash.

### P3 (High) — The frost-harvest gate is never wired to a block harvest

- **Where:** `engine/water-operations.ts#frostHarvestGateForField` (`:810-842`, zero
  callers in `src/`); `tools/registry/perennial-blocks.ts` harvest handler (`:390-419`,
  no forecast/override args); `engine/weather.ts#FROST_CROP_HARDINESS_C` (`peach: -2`);
  `engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS` (includes `peach`).
  The annual path uses its own gate (`registry-work-order-harvest.ts`), so blocks are the
  outlier.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` (no frost read).
- **Persisted before/after:** none — the gate would only refuse or stamp `qualityRisk`.
- **Ledger/NAV effect:** none directly; failing to gate permits a full-value lot minted
  into a freeze.
- **Evidence class:** source-verified.
- **Exact fix:** in the harvest handler resolve the field forecast and call
  `frostHarvestGateForField(field, forecastMinC, override)`; return its warning code
  unless `override`, and thread bounded `qualityRisk` into `harvestBlock` as a
  grade/lot haircut.
- **Negative regression:** forecast −4 °C → harvest refused, no lot, no cash.
- **Positive regression:** forecast 10 °C → one lot; an explicit override harvest
  carries the persisted risk into grade/value.

### P4 (High) — Disease pressure has no live writer; replant spread cannot start

- **Where:** `engine/perennial-blocks.ts#recordBlockDiseasePressure` (`:790-812`, zero
  callers); `#orchardReplantSuccessorPressure` (`:819-846` reads history written by
  `#removeBlock:1402-1410` from block disease); `#perennialBlockAlerts` disease row
  (`:1742-1760`); `#perennialBlockFactor` health term (`:1494-1496`);
  `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.peach = 'orchard_replant'` (`:1673`).
- **Caller chain:** none in a live run; only tests can call the writer.
- **Persisted before/after:** `diseasePressurePct`/`lastDiseaseYearIndex` never set;
  removal writes 0 into `fieldHistory`; replant inherits 0.
- **Ledger/NAV effect:** health drag (0.85–1.0), disease alert and successor pressure
  never occur.
- **Evidence class:** source-verified.
- **Exact fix:** call `recordBlockDiseasePressure` from a live path — e.g. in the
  `agronomy.ts` Night slice beside `winterInjuryStampedField` (`agronomy.ts:1370`),
  deriving a bounded annual increment from settled orchard pest/disease pressure,
  clamped 0–100 and stamped once per year; or add `manage_perennial_block action=scout`
  that writes a bounded scouting result.
- **Negative regression:** establish and never scout → `diseasePressurePct` undefined,
  health exactly 1, no disease alert, successor pressure 0.
- **Positive regression:** stamp 50 → factor ×0.925, `perennial:disease` severity medium;
  remove → `fieldHistory` disease 50; replant `successorDiseasePressure = 0.5 × base`.

### P5 (High) — Bearing-year harvest alert is suppressed and `nextTool` names a closed thin window

- **Where:** `engine/perennial-blocks.ts#perennialBlockAlerts` harvest condition
  `isBearingAge && !harvestedThisYear && day > profile.thinEndDay` (`:1763-1782`);
  `#perennialBlockView.nextTool` orders prune → thin → harvest without an
  `inWindow(day, thinStartDay, thinEndDay)` test (`:1582-1595`).
- **Caller chain:** observation fan-in (`observe-views.ts:5049`), `get_perennial_status`,
  `get_field_status`.
- **Persisted before/after:** none (read-only); consequence is a forgone ≈27,090,000¢ lot.
- **Ledger/NAV effect:** forgone sale, not a posted error.
- **Evidence class:** source-verified.
- **Exact fix:** fire the harvest alert whenever `isBearingAge && !harvestedThisYear`
  (drop `day > thinEndDay`, or gate it on the thin window having fully passed *and*
  bearing); in `nextTool` call `inWindow` before naming `thin_perennial_fruit` and prefer
  `harvest_perennial_block` when bearing and thin is out of window.
- **Negative regression:** fixture at `yearIndex 2, day 1`, age-3 block →
  `perennial:harvest:F-001` present and `nextTool === 'harvest_perennial_block'`.
- **Positive regression:** day 100 (thin open) → `nextTool === 'thin_perennial_fruit'`;
  after a real harvest → no harvest alert.

## Medium

### P6 (Medium) — Disposal/donation outlets do not apply the lien guard

- **Where:** `tools/registry/community.ts#disposeRefusedLotForDonation` (`:226-265`),
  `tools/registry/market-channels.ts#disposeRefusedLotForForcedSale` (`:209-249`),
  `tools/registry/value-added-processing.ts` fallback (`:54-56`) call
  `disposePerennialFruitLot` without a lien check; contrast `sellPerennialFruitLot:1182`.
- **Caller chain:** `record_warehouse_receipt`/`pledge_collateral` → `donate`/forced-sale/
  processing → disposal.
- **Persisted before/after:** before lot + `collateral_pledge:<lotId>`; after lot gone,
  pledge marker dangling.
- **Ledger/NAV effect:** collateral removed with no cash mint; covenant failure.
- **Evidence class:** source-verified.
- **Exact fix:** call `lienSaleStatusForLot(state, lot.id)` (`lender.ts:893`) in each
  fallback (or inside `disposePerennialFruitLot` with `applications`) and refuse with
  `SALE_REQUIRES_LIEN_RELEASE` plus its `enablingTool`.
- **Negative regression:** pledge a sound fruit lot, `donate` → refused, lot present,
  no standing gain.
- **Positive regression:** after `pay_off_lien`/`release_lien`, donation or sale succeeds
  once.

### P7 (Medium) — Advisory yield records can evict real harvest history

- **Where:** `engine/perennial-blocks.ts#recordBlockYield` appends then `slice(-4)`
  (`:677-684`); `#boundedYieldHistory` drops skipped entries first but is not used there
  (`:906-925`).
- **Caller chain:** `record_block_yield` → `recordBlockYield(..., advisory=true)`.
- **Persisted before/after:** one real `{year:2,score:0.9}` plus four later advisories →
  real row evicted.
- **Ledger/NAV effect:** indirect through the biennial term at a later harvest.
- **Evidence class:** source-verified.
- **Exact fix:** in `recordBlockYield` trim advisory rows before non-advisory rows when
  over `MAX_BLOCK_YIELD_HISTORY` (same policy as skipped), e.g. remove first
  `advisory === true`, else `shift()`.
- **Negative regression:** seed one real row, add four later advisories → real row
  retained, history length ≤ 4.
- **Positive regression:** advisory-only history stays bounded; biennial filter ignores
  all of it.

### P8 (Medium) — A skipped bearing year leaves no persisted marker at rollover

- **Where:** `engine/perennial-blocks.ts#recordBlockSkippedYear` (`:854-896`, zero
  callers); `#backfillSkippedYears` (`:932-959`) writes markers only inside a later
  `harvestBlock`.
- **Caller chain:** none at skip time.
- **Persisted before/after:** skip year 2, never harvest → `yieldHistory` unchanged;
  block remains a structure-valued asset with no penalty.
- **Ledger/NAV effect:** none; NAV retains the structure.
- **Evidence class:** source-verified.
- **Exact fix:** at the day-365/Night rollover call `recordBlockSkippedYear` for every
  bearing block with no real record for the closed year; keep the existing collision
  guard so a real harvest wins.
- **Negative regression:** bearing block, no harvest, roll to next year → exactly one
  `{year, score:0, skipped:true}` row; block stays consequential.
- **Positive regression:** harvest in the year → real row; later backfill adds no twin.

### P9 (Medium) — Thinning is one-sided: skipping is free

- **Where:** `#establishBlock:454` sets `cropLoadPct = targetCropLoadPct`; `#thinFruit`
  is the only writer (`:603-605`); `#perennialBlockFactor` penalises only `load > target`
  (`:1484-1487`).
- **Caller chain:** `thin_perennial_fruit` only.
- **Persisted before/after:** block born at 60, stays 60 unless the agent raises it; no
  neglect path raises load.
- **Ledger/NAV effect:** skipping thin costs nothing; thinning above target lowers
  quantity and grade with no upside.
- **Evidence class:** source-verified.
- **Exact fix:** add a bounded fruit-set writer at bearing/Night raising `cropLoadPct`
  toward `min(100, target + setShare)` so in-window thinning toward 60 restores factor;
  or, if thinning is optional by design, remove the annual thin alert and document
  target load as the default.
- **Negative regression:** fruit set raises load to 80; skip thin → factor ×0.90,
  lower grade.
- **Positive regression:** thin to 60 → no overload penalty; once-per-year still holds.

### P10 (Medium) — Day-keyed yield noise is a harvest-timing oracle

- **Where:** `engine/perennial-blocks.ts#perennialBlockFactor:1506-1513` uses
  `uniform(seed,'agronomy.yield_noise',clock.day,phase,0)`; factor published by
  `get_field_status` (`tools/registry/observability.ts:578-587`).
- **Caller chain:** `harvestBlock` and `perennialQualityFactorForField` share the factor.
- **Persisted before/after:** none; settlement factor varies up to 3% by harvest day.
- **Ledger/NAV effect:** up to ~813,000¢ on a 27,090,000¢ lot by choosing the best day
  at no cost.
- **Evidence class:** source-verified.
- **Exact fix:** key the noise on a block/year coordinate without `clock.day` (e.g. pass
  day index 0 with `rngPhaseCoordinate(yearIndex,'night','perennial',field.id)`), or
  make noise advisory-only and remove it from settlement.
- **Negative regression:** same block/year harvested on two days → identical factor.
- **Positive regression:** different seed → different factor; per-seed determinism kept.

### P11 (Medium) — Non-wrap "late" text before a window opens

- **Where:** `engine/perennial-blocks.ts#daysPastWindow:1621-1627` returns
  `365 - end + day` when `day < start` for non-wrap windows.
- **Caller chain:** `perennialBlockAlerts` prune/thin rows.
- **Persisted before/after:** none; message/severity wrong (day 1 thin → "216 days late").
- **Ledger/NAV effect:** none directly; misdirects the agent.
- **Evidence class:** source-verified.
- **Exact fix:** for `start <= end` return `day > end ? day - end : 0`.
- **Negative regression:** day 1 thin alert has no "late" text, severity `low`.
- **Positive regression:** day 151 → 1 day late; day 200 → 50 days late → `medium`.

### P12 (Medium) — Removal lien refusal drops the enabling tool and structure data

- **Where:** `tools/registry/perennial-blocks.ts` `remove_perennial_block` failure branch
  returns `data:{ fieldId }` (`:548`), discarding `result.data` from `removeBlock`
  (`structureId`, `reason`, `enablingTool` at `:1357-1367`).
- **Caller chain:** dispatcher → handler → `removeBlock`.
- **Persisted before/after:** none; refusal keeps state.
- **Ledger/NAV effect:** none; agent friction.
- **Evidence class:** source-verified.
- **Exact fix:** return `data:{ fieldId, ...result.data }` on failure.
- **Negative regression:** pledged `PERENNIAL-F-001` → `SALE_REQUIRES_LIEN_RELEASE`
  with `enablingTool pay_off_lien`/`release_lien` and `structureId`.
- **Positive regression:** unpledged → `OK` with `salvageValueCents`, `salvageBasis`,
  `removedStructureId`.

### P13 (Medium) — Removal never recognises the disposal loss in the ledger

- **Where:** `engine/perennial-blocks.ts#removeBlock:1417-1436` credits only salvage to
  `equipment`; `engine/finance/structure-wear-night.ts#structuresWearNight:21-31` writes
  condition/resale without a ledger posting; `computeNav#structureNavBasisCents` prices
  `fullResaleValueCents` (`scoring.ts:430-455`).
- **Caller chain:** establish → nightly wear → remove.
- **Persisted before/after:** block and structure gone; `equipment` account still holds
  `navBasis − salvage`.
- **Ledger/NAV effect:** balance sheet overstates assets vs NAV; disposal loss never
  booked. NAV itself is correct.
- **Evidence class:** source-verified.
- **Exact fix:** in `removeBlock` post `equipment_disposal_loss` debit / `equipment` credit
  for `max(0, navBasisCents − salvageValueCents)` alongside the salvage posting.
- **Negative regression:** remove after wear → equipment basis zero and loss equals wear.
- **Positive regression:** retry removal → `NO_PERENNIAL_BLOCK`, no second posting.

### P14 (Medium) — `chillHours` is published but never consumed

- **Where:** `engine/perennial-blocks.ts#PERENNIAL_PROFILES.peach.chillHours = 800`
  (`:148`); the only other reader in `src/farmbench/**` is none (display-only in
  `src/_astro/src/game/perennial-plan.ts`).
- **Caller chain:** none in the engine.
- **Persisted before/after:** no chill state; a warm winter has no consequence.
- **Ledger/NAV effect:** none; a missing consequence.
- **Evidence class:** source-verified.
- **Exact fix:** accumulate winter chill in a persisted field and apply a bounded deficit
  penalty in `perennialBlockFactor`, or remove the key from the engine profile and label
  it display-only.
- **Negative regression:** chill below 800 → bounded factor penalty.
- **Positive regression:** normal winter → no penalty.

### P15 (Medium) — Harvest has no season / bloom / fruit-set gate

- **Where:** `engine/perennial-blocks.ts#harvestBlock:968-1003` checks only field, block,
  age, establishment day, once-per-year and duplicate lot.
- **Caller chain:** `harvest_perennial_block`.
- **Persisted before/after:** a full-value lot can be minted on the first day of the
  bearing year, before bloom, once per year.
- **Ledger/NAV effect:** book-value lot with no phenology cost.
- **Evidence class:** source-verified.
- **Exact fix:** add a profile harvest window (or persisted bloom/GDD gate) and refuse
  outside it with `PRECONDITION_FAILED` + `expectedWindow`/`nextOpenDay`; disclose the
  horizon tension (a summer window makes peach unmonetisable in a short run).
- **Negative regression:** bearing-year day 1 with a 180–280 window → refused, no lot.
- **Positive regression:** in-window harvest → one lot, one history row.

### P16 (Medium) — Fruit sale bypasses the shared food-safety lot gate

- **Where:** `engine/perennial-blocks.ts#sellPerennialFruitLot:1150-1197` checks flower
  lot, existence, instant-sale basis, grade, lien and price but never
  `food-safety.ts#lotGradeHoldQuarantineBlock` (`:590`) / `#lotConsumptionBlock` (`:892`).
- **Caller chain:** `sell_perennial_fruit`.
- **Persisted before/after:** a held/quarantined fruit lot remains sellable here.
- **Ledger/NAV effect:** cash for a lot the shared safety authority refuses elsewhere.
- **Evidence class:** source-verified.
- **Exact fix:** call `lotGradeHoldQuarantineBlock(lot, clock)` before pricing and return
  its code/enablingTool on block.
- **Negative regression:** held fruit lot → refused with shared code.
- **Positive regression:** clean lot → book-value sale.

### P18 (Medium) — Long-run harvest revenue does not write down the capital basis

- **Where:** `engine/perennial-blocks.ts#harvestBlock:1004-1117` (lot value),
  `#removeBlock:1372-1390` (salvage at resale), `finance/structure-wear-night.ts:21-31`.
- **Caller chain:** harvest each bearing year, then remove.
- **Persisted before/after:** block persists; each harvest mints a lot; removal returns
  worn resale.
- **Ledger/NAV effect:** two good bearing years (~27,090,000¢ + ~36,000,000¢) plus
  salvage can exceed 60,000,000¢ establishment while the capital asset remains;
  no replant reserve is charged.
- **Evidence class:** source-verified arithmetic beyond the scored horizon.
- **Exact fix:** depreciate structure basis per harvest, add a replant reserve cost, or
  document the long-run orchard economics beside `PERENNIAL_PROFILES`.
- **Negative regression:** four-year fixture shows cumulative harvest + salvage against
  establishment; 365-day run unaffected.
- **Positive regression:** one-year run keeps NAV = cash + structure − wear only.

### M13 (Medium) — Owner-hour cap is advisory when the wellbeing seam is absent

- **Where:** `tools/registry/perennial-blocks.ts#perennialCapacityGate:42-64` returns
  `undefined` when `state.extendedSystems?.wellbeing` is absent; `#ownerHourGateDisclosure`
  (`:89-107`) publishes `enforced:false`.
- **Caller chain:** every paid perennial tool → gate → handler.
- **Persisted before/after:** hours never charged (`chargePerennialHours` also no-ops),
  so 4/2/2/3/2 h actions can run past the 12 h/day cap.
- **Ledger/NAV effect:** hidden labour subsidy; no ledger move.
- **Evidence class:** source-verified.
- **Exact fix:** derive a default `workedHoursToday = 0` seam (or a persisted owner-hours
  field) so the cap is always enforced, keeping the advisory disclosure only for legacy
  states that lack the field.
- **Negative regression:** absent wellbeing seam → cap still refuses an 11th/12th hour.
- **Positive regression:** with seam → hours charged once, `OWNER_HOURS_EXCEEDED` at cap.

## Low

### P17 (Low) — `get_perennial_status` reports only an alert count

- **Where:** `tools/registry/perennial-blocks.ts:698` sets
  `alerts: perennialBlockAlerts(state).length`.
- **Exact fix:** include bounded alert rows (id, message, severity, window, nextOpenDay,
  enablingTool) or per-block overdue flags; the data already exists in
  `perennialBlockAlerts`.
- **Negative regression:** overdue prune → status names block/window/enabling tool.
- **Positive regression:** fresh block → empty rows.

### P19 (Low) — `nextOpenDay` reports a closed window's start even while the window is open

- **Where:** `engine/perennial-blocks.ts#nextWindowOpen:1634-1645` always returns
  `startDay`.
- **Exact fix:** when the window is open return current day or `null` with `open:true`.
- **Negative regression:** prune alert on day 10 (inside 350–60) reports open, not 350.
- **Positive regression:** day 100 → next open 350.

### L20 (Low) — No replay `onceKey` on perennial postings

- **Where:** `engine/ledger.ts#postLedgerEntry:150-175` accepts `onceKey`; none of the
  perennial callers passes it.
- **Exact fix:** pass stable keys such as `perennial:establish:<fieldId>:<year>`,
  `perennial:prune:<fieldId>:<season>`, `perennial:sale:<lotId>`, `perennial:remove:<fieldId>`.
- **Negative regression:** replayed handler call → ledger unchanged by onceKey even if a
  state guard is bypassed.
- **Positive regression:** first call posts once; retry is a no-op.

## Regression pairing summary

| Finding | Negative (harm) | Positive (prevention / paid recovery) |
|---|---|---|
| P1 | Standard opening `INSUFFICIENT_FUNDS`, no state | Funded fixture → block + structure + one posting |
| P2 | Sample lot counted in NAV while sale refused | Sound lot counted and sold once |
| P3 | Frost-day harvest → full lot, gate uncalled | Clear-day lot; override persists risk |
| P4 | Never scout → health 1, no successor pressure | Stamp 50 → ×0.925 + replant pressure |
| P5 | Bearing day 1 → no alert, `nextTool` thin | Alert + harvest `nextTool`; day 100 → thin |
| P6 | Pledged lot donated/disposed → collateral lost | Released lot disposes/donates once |
| P7 | Four advisories evict real row | Real row retained, history ≤ 4 |
| P8 | Skip year, roll over → no marker | Rollover writes one skip marker |
| P9 | Fruit set 80, skip thin → ×0.90 | Thin to 60 → no overload penalty |
| P10 | Harvest on best day → +3% free | Same block/year two days → same factor |
| P11 | Day 1 thin → "216 days late" | Day 200 → 50 days late → medium |
| P12 | Pledged removal → refusal without tool | Unpledged removal → salvage data |
| P13 | Remove worn block → equipment basis left | Disposal loss posted; retry no second posting |
| P14 | Warm winter → no consequence | Chill deficit penalises; normal winter neutral |
| P15 | Day-1 harvest → lot before bloom | In-window harvest → one lot |
| P16 | Held lot sells at book | Held lot refused; clean lot sold |
| P18 | Multi-year harvest keeps salvage | Depreciated/reserved economics documented |
| M13 | No wellbeing seam → hours uncapped | Cap enforced by default |
| P17 | Overdue care → count only | Status names block/window/tool |
| P19 | Day 10 → next open 350 | In-window state reported open |
| L20 | Replay could double-post | Stable onceKeys make replay a no-op |
