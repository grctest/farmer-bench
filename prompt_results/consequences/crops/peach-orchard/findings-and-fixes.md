# Findings and fixes — peach orchard

Severity per the shared consequence contract: **Critical** (state corruption, harness crash, money
mint, core-loop blocker), **High** (major missing consequence, exploitable bypass, material compliance
or valuation failure), **Medium** (partial mechanic, hidden state or material agent friction), **Low**
(localized schema/document/helper drift). Every finding is **source-verified**; none was runtime-probed.

## Resolved since prior audit

The prior reports in this folder (historical only) listed F1–F4. None is resolved in current source:

| Old id | Old finding | Current status |
|---|---|---|
| F1 | No in-horizon monetization for a new peach block | **Still open.** `bearingAgeYears = 3`; bearing opens only at `yearIndex 2` (final playable day of a 730-day run). Additionally establishment is unaffordable at opening (**P1**). |
| F2 | Disease spread between blocks only via replant succession | **Still open and worse.** `recordBlockDiseasePressure` has no live caller, so even the replant-succession path cannot start (**P4**). |
| F3 | `chillHours` published but never consumed | **Still open.** Only the profile table and the web-client plan read it; no engine consumer (**P14**). |
| F4 | Fruit lots have no cold chain or holding loss | **Still open by documented design.** `FRUIT_INSTANT_SALE_BASIS` declares instant sale with no holding window; no cooler/`flowerQuality` seam exists on fruit lots. |

One prior claim is corrected: the old report asserted that a skipped bearing year persists through
`recordBlockSkippedYear`. Current source shows that function has **no caller**; the marker is only
backfilled by a later harvest (**P8**).

## Critical

None. No state-corruption, harness-crash or cash-mint path was proven in the peach chain.

## High

### P1 (High) — A peach block cannot be established on the canonical opening

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (40 × 1,500,000 = 60,000,000¢) and `#establishBlock` (`INSUFFICIENT_FUNDS`); `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (10,000,000¢) and `#OPERATING_LINE_CENTS` (5,000,000¢); `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`.
- **Caller chain:** dispatcher → `establish_perennial_block` → `establishBlock` → `perennialBlockValueCents`.
- **Persisted before/after:** before: no `perennialBlock`, no `PERENNIAL-F-001`, no posting. Refusal returns the original state; after is identical.
- **Ledger/NAV effect:** none on refusal.
- **Evidence class:** source-verified.
- **Exact fix:** add a bounded positive `acres` argument (≤ `field.acres`) to `establish_perennial_block` and thread it into `establishBlock` for cost, structure `capacity` and resale; or seed an orchard-capable opening scenario with ≥ 60,000,000¢; keep `get_perennial_profiles` disclosure.
- **Negative regression:** on the standard opening call `establish_perennial_block {fieldId:'F-001', cropId:'peach', trainingSystem:'open_center'}` → `INSUFFICIENT_FUNDS`; assert `state.fields[0].perennialBlock === undefined`, no `PERENNIAL-F-001`, cash still 10,000,000¢, ledger posting count unchanged.
- **Positive regression:** with a fixture cash of 60,000,000¢, the same call → `OK`; assert block `cropId:'peach'`, structure condition 100/resale 60,000,000, `equipment` +60,000,000¢, cash −60,000,000¢, holding NAV unchanged to the cent.

### P2 (High) — A refused-grade fruit lot is still carried at book value in NAV

- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (inventory sums every `lot.valueCents`); `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES` (`['sample']`) and `#sellPerennialFruitLot` (`QUALITY_REFUSED`).
- **Caller chain:** `harvestBlock` mints `FRUIT-F-001-2` with grade `sample` → `computeNav` counts it → `sell_perennial_fruit` refuses it → only a 2,500¢ disposal exits.
- **Persisted before/after:** the lot persists at `valueCents` after the refusal; disposal removes it and posts `losses` 2,500¢.
- **Ledger/NAV effect:** holding NAV +13,416,000¢ for a 40-acre age-3 sample lot; forced NAV +11,403,600¢ at the 0.85 inventory haircut. Realizable value is negative.
- **Evidence class:** source-verified.
- **Exact fix:** add `perennialLotNavValueCents(lot)` in `perennial-blocks.ts` returning 0 when `FRUIT_REFUSED_GRADES.includes(lot.grade)`, and use it in `collectRawSums` (and thus both bases) instead of raw `lot.valueCents`; keep book value on the lot for provenance.
- **Negative regression:** state with a sample peach lot 412,800 lb / 13,416,000¢ → `computeNav(...).inventory` excludes it; `sell_perennial_fruit {lotId}` → `QUALITY_REFUSED`; `donate` → paid disposal.
- **Positive regression:** US No. 1 peach lot 550,200 lb / 27,510,000¢ → counts fully in NAV and sells for 27,510,000¢ cash.

### P3 (High) — The frost-harvest gate is never wired to a perennial block harvest

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (exported, zero callers); `src/farmbench/tools/registry/perennial-blocks.ts` harvest handler (no forecast/override args); `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (`peach: -2`); `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS` (includes `peach`). The annual harvest path does call `frostHarvestGate` (`registry-work-order-harvest.ts`), so the block path is the outlier.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` (no frost read).
- **Persisted before/after:** none; the gate would only refuse or stamp risk.
- **Ledger/NAV effect:** none directly; it would prevent harvesting a full-value lot into a frost event.
- **Evidence class:** source-verified.
- **Exact fix:** in the harvest handler resolve the field forecast (`weatherForStateRead`) and call `frostHarvestGateForField(field, forecastMinC, override)`; refuse unless `override` with the gate's warning code, and thread `qualityRisk` into `harvestBlock` as a bounded grade/lot haircut.
- **Negative regression:** forecast −4 °C (below peach −2 °C) → `harvest_perennial_block` refused with the frost warning; no lot, no cash.
- **Positive regression:** forecast 10 °C → harvest proceeds and mints the lot; a frost override harvest carries the persisted quality risk.

### P4 (High) — Disease pressure has no live writer, so the disease carry-over chain cannot start

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (zero callers); `#orchardReplantSuccessorPressure` (reads history written only by `#removeBlock` from block disease); `#perennialBlockAlerts` disease row; `#perennialBlockFactor` health factor. `ROTATION_PATHOGEN_HOST_GROUPS.peach = 'orchard_replant'` exists in `crop-quality.ts`.
- **Caller chain:** none in a live run; only tests can call the writer.
- **Persisted before/after:** `diseasePressurePct` and `lastDiseaseYearIndex` are never set in play, so after removal `fieldHistory[].diseasePressurePct` is always 0 and a replant inherits 0.
- **Ledger/NAV effect:** the health drag (`0.85–1.0`) and the `perennial:disease` alert never occur; the replant NAV/quality pressure never occurs.
- **Evidence class:** source-verified.
- **Exact fix:** call `recordBlockDiseasePressure` from a live path — e.g. the agronomy Night slice beside `winterInjuryStampedField`, deriving a bounded annual increment from the field's settled pest/disease pressure (or a seeded orchard disease draw), capped at 100 and stamped once per year; or add `manage_perennial_block action=scout` that writes a bounded scouting result.
- **Negative regression:** establish, never scout → `diseasePressurePct` undefined, health factor exactly 1, no disease alert.
- **Positive regression:** stamp 50 → factor ×0.925, alert severity medium; remove → `fieldHistory` disease 50 → replant `successorDiseasePressure` 0.5 × base.

### P5 (High) — The only bearing day in a 730-day run is not disclosed

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` harvest condition `isBearingAge && !harvestedThisYear && day > profile.thinEndDay`; `#perennialBlockView` `nextTool` ordering (prune → thin → bearing harvest). On `yearIndex 2, day 1`, `day 1 ≤ 150` and `lastThinYearIndex ≠ yearIndex`, so no harvest alert fires and `nextTool` is `thin_perennial_fruit` even though the thin window opens only at day 90. `nextHarvestYearIndex` does equal 2, but it is a year, not a day-level action, and every actionable hint points at thin.
- **Caller chain:** observation fan-in (`observe-views.ts`) and `get_perennial_status`.
- **Persisted before/after:** none (read-only). The consequence is a missed harvest worth ≈ 27,510,000¢.
- **Ledger/NAV effect:** forgone lot and cash, not a posted error.
- **Evidence class:** source-verified.
- **Exact fix:** fire the harvest alert whenever `isBearingAge && !harvestedThisYear` (drop `day > thinEndDay`, or allow it once the thin window has fully passed *and* bearing); in `nextTool` check `inWindow(day, thinStartDay, thinEndDay)` before naming `thin_perennial_fruit`, and prefer `harvest_perennial_block` when bearing and thin is out of window.
- **Negative regression:** fixture at `yearIndex 2, day 1` with a 3-year-old block → `perennial:harvest:F-001` present and `nextTool === 'harvest_perennial_block'`.
- **Positive regression:** inside the thin window (day 100) → `nextTool === 'thin_perennial_fruit'`; after a harvest → no harvest alert.

## Medium

### P6 (Medium) — Lien guard is not consumed by donation or disposal of a pledged fruit lot

- **Where:** `src/farmbench/tools/registry/community.ts` `donate` handler (consumes the lot with no lien check); `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` (no lien check); contrast `#sellPerennialFruitLot` which calls `lienSaleGuard`. `record_warehouse_receipt` accepts any inventory lot, so a fruit lot can be pledged.
- **Caller chain:** `record_warehouse_receipt` → `pledge_collateral` → `donate` / donation·processing·forced-sale disposal fallbacks.
- **Persisted before/after:** before: pledged lot + `collateral_pledge:<lotId>` + collateral funds. After donation: lot gone, pledge and funds marker remain dangling.
- **Ledger/NAV effect:** the lender's collateral disappears; no cash mint, but a material collateral/covenant failure.
- **Evidence class:** source-verified.
- **Exact fix:** in the donation handler and in the three disposal fallbacks (or inside `disposePerennialFruitLot` by passing `applications`), call `lienSaleStatusForLot(state, lot.id)` and refuse with `SALE_REQUIRES_LIEN_RELEASE` plus its `enablingTool` (`pay_off_lien`/`release_lien`).
- **Negative regression:** pledge a sound fruit lot, then `donate {product:'peach', lotId, quantity}` → `SALE_REQUIRES_LIEN_RELEASE`, lot still present, no standing gain.
- **Positive regression:** record payoff + release, then donate → succeeds; or sell through `sell_perennial_fruit` after release → cash once.

### P7 (Medium) — Advisory yield records can evict real harvest history

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` appends and `slice(-MAX_BLOCK_YIELD_HISTORY)`; `#boundedYieldHistory` (used by harvest/backfill) drops skipped entries first but `recordBlockYield` does not use it.
- **Caller chain:** `record_block_yield` (advisory) → `recordBlockYield(..., advisory=true)`.
- **Persisted before/after:** one real entry `{year:2, score:0.9}` plus four later advisory entries → the real entry is evicted; the biennial mean loses its only real sample.
- **Ledger/NAV effect:** indirect through the biennial term at a later harvest.
- **Evidence class:** source-verified.
- **Exact fix:** in `recordBlockYield` trim advisory entries before any non-advisory entry when over the cap (same policy as skipped), e.g. while `next.length > MAX` remove the first `advisory === true` entry, else shift.
- **Negative regression:** seed one real harvest entry, call `record_block_yield` in four later years → real entry retained; `MAX_BLOCK_YIELD_HISTORY` still ≤ 4.
- **Positive regression:** four advisory entries only → history bounded at 4 and the biennial filter still ignores all of them.

### P8 (Medium) — A skipped bearing year leaves no persisted marker

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (zero callers); `#backfillSkippedYears` (writes skipped entries only inside a later `harvestBlock`).
- **Caller chain:** none at skip time.
- **Persisted before/after:** skip year 2 and never harvest → `yieldHistory` unchanged (no skipped entry); the block remains a structure-valued asset with no penalty.
- **Ledger/NAV effect:** none; the asset keeps its NAV.
- **Evidence class:** source-verified.
- **Exact fix:** at year rollover (or on the Night pass that closes day 365) call `recordBlockSkippedYear` for every bearing block with no real record for the closed year; alternatively call it from the `perennial:harvest` alert settlement.
- **Negative regression:** bearing block, no harvest, roll to next year → `yieldHistory` contains `{year:2, score:0, skipped:true}` and the block stays consequential.
- **Positive regression:** harvest in the year → a real entry exists; a later backfill adds no duplicate skipped marker for that year.

### P9 (Medium) — Thinning is one-sided: skipping it is free and over-thinning only hurts

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` sets `cropLoadPct = targetCropLoadPct`; `#thinFruit` is the only writer of `cropLoadPct`; `#perennialBlockFactor` penalizes only `load > targetCropLoadPct`.
- **Caller chain:** `thin_perennial_fruit` is the only way load changes.
- **Persisted before/after:** a block is born at 60 and stays 60 unless the agent deliberately raises or lowers it; no neglect path raises it.
- **Ledger/NAV effect:** skipping thin costs nothing; thinning above target lowers both quantity and grade with no yield upside; thinning below target costs 1,200,000¢ + 2 h for no gain.
- **Evidence class:** source-verified.
- **Exact fix:** add a fruit-set writer (Night/bearing) that raises `cropLoadPct` toward a bounded biological set (e.g. min(100, target + setShare)) so in-window thinning toward 60 restores the factor; or, if thinning is optional by design, remove the annual thin alert/requirement and state that target load is the default.
- **Negative regression:** fruit set raises load to 80, skip thin → factor ×0.9 and US No. 2.
- **Positive regression:** after set, thin to 60 → no overload penalty; one thin per year still enforced.

### P10 (Medium) — Day-keyed yield noise is a harvest-timing oracle

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`: `uniform(seed,'agronomy.yield_noise', clock.day, phase, 0)` inside the daily-varying `clock.day` coordinate; the factor is published by `get_field_status`.
- **Caller chain:** `harvestBlock` and `perennialQualityFactorForField` share it.
- **Persisted before/after:** none; the settlement factor changes by up to 3% with the harvest day.
- **Ledger/NAV effect:** up to ~825,000¢ on a 27,500,000¢ lot by choosing the best day, with no agronomic cost.
- **Evidence class:** source-verified.
- **Exact fix:** key the noise draw on a block/year coordinate without `clock.day` (e.g. `rngPhaseCoordinate(clock.yearIndex, 'night', 'perennial', field.id)` as day index 0), or publish the noise as an advisory band and remove it from settlement.
- **Negative regression:** same block/year, harvest on two different days → identical factor.
- **Positive regression:** different seed → different factor; determinism per seed preserved.

### P11 (Medium) — Care alerts report "late" before a non-wrap window opens

- **Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` non-wrap branch returns `365 - end + day` when `day < start`.
- **Caller chain:** `perennialBlockAlerts` thin/prune rows.
- **Persisted before/after:** none; message and severity are wrong.
- **Ledger/NAV effect:** none directly; it misdirects the agent.
- **Evidence class:** source-verified.
- **Exact fix:** for `start <= end` return `day > end ? day - end : 0`.
- **Negative regression:** day 1 thin alert has no "late" text and severity `low`.
- **Positive regression:** day 151 → 1 day late; day 200 → 50 days late → `medium`.

### P12 (Medium) — Removal lien refusal drops the enabling tool and structure data

- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts` `remove_perennial_block` failure branch returns `data: { fieldId }`, discarding `result.data` from `removeBlock` (`structureId`, `reason`, `enablingTool`).
- **Caller chain:** dispatcher → handler → `removeBlock`.
- **Persisted before/after:** none; refusal keeps state.
- **Ledger/NAV effect:** none; agent friction.
- **Evidence class:** source-verified.
- **Exact fix:** return `data: { fieldId, ...result.data }`.
- **Negative regression:** pledged `PERENNIAL-F-001` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` `pay_off_lien` (or `release_lien` after payoff).
- **Positive regression:** unpledged block → `OK` with `salvageValueCents`, `salvageBasis`, `removedStructureId`.

### P13 (Medium) — The capital basis is not written down on structure wear or removal

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` debits `equipment`; `#removeBlock` credits only salvage to `equipment`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` writes condition/resale without a ledger write-down.
- **Caller chain:** establish → wear → remove.
- **Persisted before/after:** after removal the block and structure are gone while the `equipment` account still holds `navBasis − salvage`; with zero salvage in the establishment-harvest year the full 60,000,000¢ remains.
- **Ledger/NAV effect:** the ledger balance sheet overstates assets versus NAV; the disposal loss is never recognized.
- **Evidence class:** source-verified.
- **Exact fix:** at removal post `equipment_disposal_loss` debit / `equipment` credit for `max(0, navBasisCents - salvageValueCents)`; optionally post the monthly wear write-down in `structuresWearNight` for structures carrying a full basis. NAV is unaffected because the `equipment` account is not a NAV bucket.
- **Negative regression:** remove after wear → the block's `equipment` balance is 0 and the disposal loss equals the wear.
- **Positive regression:** retry removal → `NO_PERENNIAL_BLOCK` and no second posting.

### P14 (Medium) — `chillHours` is published but never consumed by the engine

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.peach.chillHours` (800); the only other reader is `src/_astro/src/game/perennial-plan.ts` (display).
- **Caller chain:** none in the engine.
- **Persisted before/after:** no chill state exists; a warm winter has no consequence.
- **Ledger/NAV effect:** none; a missing consequence.
- **Evidence class:** source-verified.
- **Exact fix:** accumulate winter chill in a persisted field and apply a bounded chill-deficit penalty in `perennialBlockFactor` (or remove the field from the engine profile and document it as display-only).
- **Negative regression:** warm winter with chill below 800 → bounded factor penalty.
- **Positive regression:** normal winter → no penalty.

### P15 (Medium) — Harvest has no season, bloom or fruit-set gate

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` checks only age, establishment day, once-per-year and duplicate lot.
- **Caller chain:** `harvest_perennial_block`.
- **Persisted before/after:** a full-value lot can be minted on yearIndex 2 day 1 (March 1 of the third crop year, before peach bloom), once per year.
- **Ledger/NAV effect:** the lot value is minted with no phenology cost.
- **Evidence class:** source-verified.
- **Exact fix:** add a profile harvest window (or a persisted bloom/fruit-set/GDD gate) and refuse outside it with `PRECONDITION_FAILED` plus `expectedWindow`/`nextOpenDay`. Note the horizon tension: on a 730-day run the only bearing day is yearIndex 2 day 1, so a spring/summer window would make peach unmonetizable inside 730 days — which is itself the honest economic result and should be disclosed.
- **Negative regression:** harvest on yearIndex 2 day 1 with a 180–280 window → refused, no lot.
- **Positive regression:** harvest inside the window → one lot, one history entry.

### P16 (Medium) — The fruit sale bypasses the shared lot consumption gate

- **Where:** `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` checks flower, existence, instant-sale basis, refused grade, lien and price, but never `lotGradeHoldQuarantineBlock` / `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts`).
- **Caller chain:** `sell_perennial_fruit`.
- **Persisted before/after:** a held/quarantined/residue-failed fruit lot remains sellable through this outlet.
- **Ledger/NAV effect:** cash could be received for a lot the shared safety authority refuses elsewhere.
- **Evidence class:** source-verified.
- **Exact fix:** call `lotGradeHoldQuarantineBlock(lot, clock)` before pricing and return its `code`/`enablingTool` on block.
- **Negative regression:** fruit lot with a persisted hold → `sell_perennial_fruit` refused with the shared code.
- **Positive regression:** clean lot → sale proceeds at book value.

### P17 (Medium) — `get_perennial_status` reports only an alert count

- **Where:** `src/farmbench/tools/registry/perennial-blocks.ts` `get_perennial_status` `data.alerts = perennialBlockAlerts(state).length`.
- **Caller chain:** read tool.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none; observability friction.
- **Evidence class:** source-verified.
- **Exact fix:** include a bounded alert row list (id, message, severity, expectedWindow, nextOpenDay/Year, enablingTool) or per-block overdue flags.
- **Negative regression:** overdue prune → the status payload names the block, window and enabling tool.
- **Positive regression:** freshly cared block → empty rows.

### P18 (Medium) — Multi-year harvest revenue recurs while the capital salvage is retained

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (lot value), `#removeBlock` (salvage at resale), `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (0.5 condition point/month).
- **Caller chain:** harvest each year, then remove.
- **Persisted before/after:** the block persists; each harvest appends a lot; removal later returns ≈ 59,000,000¢ after three years of wear.
- **Ledger/NAV effect (source-derived, beyond the 730-day horizon):** first bearing year ≈ 27,510,000¢, age-4+ years ≈ 36,000,000¢ (clamp 1.2) with biennial off-years ≈ 31,680,000¢; two bearing years exceed the 60,000,000¢ establishment cost while the capital asset remains.
- **Evidence class:** source-verified arithmetic, not a scored-horizon result.
- **Exact fix:** if this is unintended, depreciate the structure basis by harvest (lower `resaleValueCents` proportionally), add a replant reserve/cost per harvest, or cap lifetime harvests; if intended orchard economics, document it beside `PERENNIAL_PROFILES`.
- **Negative regression:** a four-year fixture records cumulative harvest plus terminal salvage against establishment and shows the net; the within-365 run is unaffected.
- **Positive regression:** a one-year run with no bearing year keeps NAV = cash + structure − wear only.

## Low

### P19 (Low) — `nextOpenDay` reports the window start even while a wrap window is open

- **Where:** `src/farmbench/engine/perennial-blocks.ts#nextWindowOpen` always returns `startDay`.
- **Exact fix:** when the window is currently open return the current day (or `null` with an `open: true` flag).
- **Negative regression:** prune alert on day 10 (inside 350–60) reports the window is open, not "next open 350".
- **Positive regression:** on day 100 it reports the next open at 350.

### P20 (Low) — The payback alert names no enabling tool

- **Where:** `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` builds an alert without `enablingTool`.
- **Exact fix:** set `enablingTool: 'get_perennial_status'` (the read that explains cost versus realizable value), or mark it explicitly advisory with no action.
- **Negative regression:** a juvenile peach block's payback alert carries `get_perennial_status`.
- **Positive regression:** no block → no alert.

## Regression pairing summary

The negative column is the harm attempted (current behaviour unless noted); the positive column is
the prevention or paid recovery that must change the outcome without minting value.

| Finding | Negative scenario (harm attempted) | Positive scenario (prevention/recovery) |
|---|---|---|
| P1 | Establish at opening → `INSUFFICIENT_FUNDS`, no state | Funded fixture → block + structure + one posting |
| P2 | Sample lot counted in NAV while sale is refused | Sound lot counted and sold once |
| P3 | Frost-day harvest → full lot; the gate is never consulted | Clear-day harvest → lot; an override persists the risk |
| P4 | No scout → no disease, health factor exactly 1 | Stamp 50 → ×0.925 + successor pressure |
| P5 | Bearing day → no harvest alert, `nextTool` names a closed thin window | Bearing day → harvest alert and harvest named |
| P6 | Pledged lot donated/disposed → lender collateral gone | Released lot donation → succeeds |
| P7 | Four advisories evict the only real history entry | Advisory-only history stays bounded, mean unaffected |
| P8 | Skip the bearing year, never harvest → no marker at all | Rollover writes one skipped marker; a harvest year writes a real entry with no skipped twin |
| P9 | Load 80, skip thin → ×0.9 and US No. 2 with no alternative | Fruit set then thin to 60 → no overload penalty |
| P10 | Read the daily factor and harvest on the best day → up to +3% free | Same block/year on two days → same factor |
| P11 | Day 1 alert claims 216 days late | Day 200 → 50 days late → `medium` |
| P12 | Pledged removal → refusal without the enabling tool | Unpledged removal → salvage data |
| P13 | Remove a worn block → the equipment basis remains | Retry → no second posting |
| P14 | Warm winter → no consequence | Normal winter → no penalty; after a fix a chill deficit lowers the factor |
| P15 | Harvest on yearIndex 2 day 1 → full-value lot before bloom | In-window harvest → one lot |
| P16 | Held lot sells through the fruit outlet at book | Clean lot → sold |
| P17 | Overdue care → only an alert count | Fresh block → empty rows and no alert |
| P18 | Four-year run repeats harvest while salvage is retained | One-year run: NAV = cash + structure − wear only |
| P19 | Day 10 (window open) → reports next open 350 | Day 100 → next open 350 |
| P20 | Juvenile block → alert with no enabling tool | No block → no alert |
