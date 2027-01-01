# Findings and fixes

Severity-ranked findings for `prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md`.
Re-derived on 2026-12-30 from the current tree, with fixed-seed dispatcher
probes (`--seed 1`, direction confirmed on `--seed 2`).

Method: `source-verified` live-caller tracing plus `runtime-probed` dispatcher
invocations (`probes/probe-oilseed-sunflower.seed1.ts`). No mint defect was
found in the oilseed settlement path: every payable is derived from state, the
inventory lot is debited, and the two channels refuse each other's units.

## F1 — HIGH — `get_market_channels` capacity readout is stale after a sale

- **Symptom:** after a 2,000 lb `oil_crush` sale the sale response reports
  `remainingCapacity: 498000`, but `get_market_channels` reports
  `soldToday: 0, remainingCapacity: 500000, capacity: 500000, counterKey:
  "oil_crush:sunflower:lb"`.
- **Cause:** the writer keys the day-scoped counter
  `oil_crush:sunflower:lb:0:1` at
  `src/farmbench/tools/registry/market-channels.ts:1001`
  (`directSalesCounterKey(...) + ":${yearIndex}:${day}"`), while the reader
  builds `directSalesCounterKey(channel.id, channelCrop, saleUnit)` without
  the suffix at `src/farmbench/tools/registry/quotes.ts:323` (the lookup is
  `directSales[counterKey] ?? 0` at 331).
- **Evidence:** `probe-oilseed-sunflower.seed1.output.jsonl` — the
  `get_market_channels oil_crush AFTER 2000 lb sale` line and the
  `get_market_standing` line (`oil_crush:sunflower:lb:0:1: 2000`).
- **Fix:** extract one `directSalesDayKey(channelId, crop, unit, clock)`
  helper next to `directSalesCounterKey` in
  `src/farmbench/engine/direct-channels.ts` and call it from both
  `sell_direct` and `get_market_channels`. (The sale writer already aggregates
  day-scoped keys by channel prefix at `market-channels.ts:1006-1014`; the
  reader should mirror that.)
- **Live-caller chain:** `sell_direct` → `directSalesCounterKey` (writer) vs
  `get_market_channels` → `directSalesCounterKey` (reader); both are wired.

## F2 — HIGH — every `sell_direct` to `oil_crush` docks buyer standing by −2

- **Symptom:** the honest 2,000 lb sale reports `standing: 50, nextStanding:
  48`, and `get_market_standing` records `counterpartyStanding.oil_crush: 48`.
  No sale ever earns the +2 on-time credit; standing can only fall.
- **Cause:** `sell_direct` creates no `scheduled` delivery booking, so
  `directDeliveryOutcome` returns `deliveredOnTime: false` on the
  `channelBookings.length === 0` branch
  (`src/farmbench/engine/direct-channels.ts:186`), and
  `directStandingDelta(true, false)` returns −2 (`direct-channels.ts:147`).
- **Evidence:** probe lines `honest oil_crush sale` (`standing:50,
  nextStanding:48`) and `get_market_standing after sale`
  (`counterpartyStanding: {"oil_crush":48}`), seed 1 and seed 2.
- **Fix:** in `sell_direct` (or in `directDeliveryOutcome`), record a real
  same-tick delivery fulfilment when the settlement completes, or treat a
  filled same-tick order as `deliveredOnTime: true`; then
  `directStandingDelta(true, true)` returns +2. Do not add a caller flag —
  the outcome must stay state-derived.
- **Live-caller chain:** `sell_direct` → `directDeliveryOutcome` →
  `directStandingDelta` → `clampStanding` → `counterpartyStanding`.

## F3 — HIGH — `buildObservation` hides the oil-buyer terms and routes lots to `sell_spot`

- **Symptom:**
  - `sales.saleableLots[0]` for a sunflower lot shows `unit: "lb"`,
    `basePriceCentsPerUnit: 25`, `testWeightLbPerBu: 30`, but
    `enablingTool: "sell_spot"` (not `sell_direct`).
  - `catalogues.channels` carries only
    `{id, name, channelType, cropIds}` for `oil_crush` — no `saleUnit`,
    `price_premium_pct`, `accepted_grades`, or `capacity`.
  - With the four opening input lots in inventory, the sunflower lot is not
    in `sales.saleableLots` at all (`oilLotVisible: false`; only `["L-001"]`
    is returned). The observation `opportunities` list omits
    `sell_direct_channel` (cap 8).
- **Cause:**
  - `src/farmbench/engine/observe.ts:6485` maps the catalog channels down to
    four fields.
  - `src/farmbench/engine/observe-views.ts:1850` hard-codes
    `enablingTool: saleGate.sellable ? 'sell_spot' : ...`.
  - `src/farmbench/engine/observe-views.ts:1619` takes `saleable` sorted by
    lot id and `.slice(0, SALES_SLICE_LIMIT)` (4,
    `observe-views-slices.ts:110`), then `boundSalesSlices` may trim to one.
- **Evidence:** probe lines `get_observation with 4 opening lots + 3 injected
  lots` and `get_observation with sunflower lot inside slice`.
- **Fix:**
  - Publish `saleUnit: marketPriceUnit(crop)`, `price_premium_pct`,
    `capacity`, `accepted_grades` on `catalogues.channels`.
  - In `buildSalesObservationSlices`, pick the best-fitting channel for a lot's
    unit (e.g. `sell_direct` when an oil-crush / direct channel accepts the
    crop) instead of unconditional `sell_spot`.
  - Do not let the opening input lots evict harvested crop lots from the
    `saleableLots` slice: exclude non-saleable inputs (diesel, ration,
    bedding, spare-parts) before applying `SALES_SLICE_LIMIT`.

## F4 — MEDIUM — `get_market_prices` publishes no quote unit

- **Symptom:** `get_market_prices` returns `sunflower: 25` and
  `sunflower_flowers: 900` with profiles
  `{basePriceCents, preHarvestPeakDay, harvestPeakDay}` and no `unit`.
- **Cause:** the live `state.market.priceProfiles` built from the catalog
  base prices never stamp `unit` (`createMarketState` at
  `src/farmbench/engine/markets.ts:503-508`), and the read tool returns the
  raw market state (`src/farmbench/tools/registry/observe.ts:966-970`).
- **Evidence:** direct probe call (`sunflowerPrice: 25`, profile has no unit);
  `get_market_prices` in the orientation stage.
- **Fix:** in `createMarketState` stamp
  `unit: marketPriceUnit(key, profile)` on each profile (or attach a
  `priceUnits` map to the `get_market_prices` response from
  `marketPriceUnit`), so 25 reads as 25 c/lb.

## F5 — MEDIUM — caller-supplied `unit` alias is silently ignored

- **Symptom:** `sell_direct` with `unit: "bu"` returns
  `ignoredArgs: ["priceCentsPerUnit","price"]`; `unit` is silently dropped
  (settlement still uses `lb`, so there is no mispricing).
- **Cause:** `IGNORED_SALE_PRICE_ARGS`
  (`src/farmbench/engine/markets.ts:221`) and the extra
  `ignoredInputArgs` set at `market-channels.ts:991` contain price/grade
  aliases but no `unit`/`saleUnit`.
- **Evidence:** probe line `forged caller price/unit on oil_crush`.
- **Fix:** add `unit`, `saleUnit`, `unitName` to the ignored-args set (or
  explicitly return `UNIT_MISMATCH` when a caller unit disagrees with
  `channelSaleUnit`), so the alias is reported rather than silently dropped.

## F6 — MEDIUM — `flowerLotMassPathRefusal` has zero live callers

- **Symptom:** the helper documented in `lat.md/flowers.md` as the mass-path
  refusal authority (`src/farmbench/engine/flower-enterprise.ts:64`) is not
  referenced anywhere in `src/farmbench/` or `tests/`.
- **Evidence:** `rg -n flowerLotMassPathRefusal src/farmbench` returns only
  the definition. `lat.md/flowers.md` names it.
- **Fix:** either wire it into the mass-based outlet gates
  (`bushelOnlyLotBlock` / mass storage paths) so it is the enforcement
  authority, or remove the doc claim. The working isolation today is the
  `sell_direct` unit gate (`market-channels.ts:666-695`), so this is a dead
  documented helper rather than an open hole.

## F7 — LOW — no `oil_crush` regression test

- **Symptom:** `rg -n oil_crush tests` returns no matches; no test pins the
  oilseed pound settlement, the 30 lb/bu conversion, the unit-mismatch guard
  against `florist_direct`, or `IGNORED_SALE_PRICE_ARGS` for the oil channel.
- **Fix:** add a focused test (e.g.
  `tests/unit/engine/sunflower-oil-buyer.test.ts`) using the existing
  `tests/unit/entity-readiness/crops-sunflower.test.ts` harvest helper and
  asserting the probe values (unit `lb`, 26/25/23 c/lb, `UNIT_MISMATCH` on
  cross-channel attempts).

## F8 — LOW — `oil_crush` has no `accepted_grades` allowlist

- **Symptom:** `channelAcceptsGrade` (`direct-channels.ts:63`) returns true
  for any grade except `cull` when a channel has no `accepted_grades`. An
  unexpected ornamental grade on a pound lot would be priced by
  `GRADE_DISCOUNTS` rather than rejected.
- **Evidence:** `get_market_channels` shows `accepted_grades: null` for
  `oil_crush`; `GRADE_DISCOUNTS['florist_a'] === 0`.
- **Fix:** declare a grain/oilseed accepted-grade list on `oil_crush` (or have
  the tool refuse ornamental grade labels on non-flower crops).

## F9 — LOW — rejection payloads do not name an `enablingTool`

- **Symptom:** `UNIT_MISMATCH` and `VALIDATION_ERROR` sale rejections return
  `channel`, `crop`, `lotId`, `expectedUnit`, `actualUnit` — no
  `enablingTool`. The lens asks every rejection to name the enabling tool.
- **Evidence:** probe direct-invoke lines show `dataKeys:
  ["channel","crop","lotId","expectedUnit","actualUnit"]` and
  `["channel","crop","reason"]`.
- **Fix:** include `enablingTool: 'get_market_channels'` (unit) or
  `'get_market_channels' / 'sell_direct'` (crop) on these refusals, mirroring
  the other `sell_direct` rejection payloads.

## F10 — GAP — no 365-day season loop

- **Symptom:** the fixed-seed 365-day season loop was not run (time-capped).
  Every settlement stage is proven through the dispatcher on seeds 1 and 2,
  but a full-year NAV/cash record is not attached.
- **Fix / next run:** execute one `--seed 1` 365-day loop with a sunflower
  rotation and sell each harvest into `oil_crush`; record end cash, NAV,
  standing and the day-scoped direct-sales ledger.

## Implementation status (2026-12-31)

Re-derived against the current tree. Two findings (F1, F2) and the dead-helper
finding (F6) had already been closed by earlier audit fixes in the shared tree
(direct-channel day-scoped counters / on-time delivery outcome / drying
callers); they are retained here and verified rather than re-applied. The
remaining gaps were fixed at the root cause and covered by a new regression
suite `tests/unit/engine/sunflower-oil-buyer.test.ts`.

| Finding | Severity | Status | Files / symbols changed | Verification evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified (already in tree, re-verified) | `src/farmbench/tools/registry/quotes.ts` (`get_market_channels` day-scoped `counterKey`), `src/farmbench/tools/registry/market-channels.ts` (sale writer `directSalesCounterKey` + day suffix) | Probe seed 1/2: `soldToday: 2000`, `remainingCapacity: 498000`, `counterKey: oil_crush:sunflower:lb:0:1`; regression tests `sunflower-oil-buyer.test.ts` F1 day-scoped counter + day/year rollover |
| F2 | HIGH | Implemented and verified (already in tree, re-verified) | `src/farmbench/engine/direct-channels.ts` (`directSaleDeliveryOutcome`), `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` calls it) | Probe seed 1/2: honest sale `standing: 50 → nextStanding: 52`, `get_market_standing.counterpartyStanding.oil_crush: 52`; regression test F2 |
| F3 | HIGH | Implemented and verified | `src/farmbench/engine/observe.ts` (catalogues channel terms already present; sale slice no longer evicted by opening inputs); `src/farmbench/engine/observe-views.ts` (`directWeightOutlet` + `quoteEnablingTool` routes weight-unit direct-channel lots to `sell_direct`) | Probe: `oil_crush` catalogue has `saleUnit: lb`, `dailyCapacityUnits: 500000`, `pricePremiumPct: 4`, `acceptedGrades`; `saleableLots` contains the injected sunflower lot and `enablingTool: sell_direct`; regression tests F3 |
| F4 | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_market_prices` publishes `priceUnits` from `marketPriceUnit`) | Regression test F4: `priceUnits.sunflower = 'lb'`, `sunflower_flowers = 'bunch'`, `corn = 'bu'` |
| F5 | MEDIUM | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`sell_direct` handler arg surface admits `unit`/`saleUnit`/`unitName`), `src/farmbench/tools/registry/market-channels.ts` (`ignoredInputArgs` echoes them) | Probe seed 1/2: forged `unit: 'bu'` settles at 26 c/lb with `ignoredArgs: ["priceCentsPerUnit","price","unit"]`; regression test F5 |
| F6 | MEDIUM | Implemented and verified (callers already in tree) | `src/farmbench/engine/drying.ts` (`flowerLotMassPathRefusal` callers), `src/farmbench/engine/flower-enterprise.ts` (definition) | `rg -n flowerLotMassPathRefusal src/farmbench` finds drying callers; `tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` MXF-05 passes |
| F7 | LOW | Implemented and verified | New `tests/unit/engine/sunflower-oil-buyer.test.ts` (pound harvest 30 lb/bu, oil_crush settlement, cross-channel unit rejection, ignored price/unit aliases) | `bun test tests/unit/engine/sunflower-oil-buyer.test.ts` → 11 pass |
| F8 | LOW | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` (`oil_crush.accepted_grades` grain/oilseed allowlist) | Probe `get_market_channels.accepted_grades`; regression test F8: a `florist_a` grade on a `lb` lot is refused `UNACCEPTED_GRADE`; `bun run catalog` passes |
| F9 | LOW | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts` (`UNIT_MISMATCH` / crop `VALIDATION_ERROR` payloads now carry `enablingTool: 'get_market_channels'`) | Probe direct-invoke `dataKeys` include `enablingTool`; regression test F9 |
| F10 | GAP | Blocked for the 365-day tick sweep (compute cap); bounded season-loop coverage implemented | `tests/unit/engine/sunflower-oil-buyer.test.ts` (day + crop-year rollover, full harvest → oil_crush settlement chain) | The operational instruction forbids 365/730-day sweeps; no 365-day tick loop was run. The dispatcher probe (seeds 1 and 2) and the regression suite verify every settlement stage, day rollover and the day-scoped ledger |

Intentional behaviour changes:

- `get_market_prices` now includes a `priceUnits` map (`Record<crop, unit>`)
  derived from `marketPriceUnit`; the existing `pricesCents`/`priceProfiles`
  fields are unchanged.
- `sell_direct` accepts and echoes caller `unit`/`saleUnit`/`unitName` aliases
  in `ignoredArgs` instead of rejecting the whole call at the schema boundary.
- A weight-unit grain/oilseed lot that has a direct channel accepting its
  stored grade is now observed with `enablingTool: 'sell_direct'` (instead of
  `sell_spot`/`haul_load`).
- `oil_crush` now declares a grain/oilseed `accepted_grades` allowlist, so a
  stray ornamental grade (`florist_a` etc.) is rejected rather than priced by
  the shared grade-discount table.
- Unit/crop sale rejections carry `enablingTool: 'get_market_channels'`.
