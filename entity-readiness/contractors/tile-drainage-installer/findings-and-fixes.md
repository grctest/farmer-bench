# Findings and fixes — `tiling` tile-drainage installer

Ranked **Critical → Low**. Every finding is `source-verified` from current `src/`; none was runtime-probed. Each carries an exact file/symbol fix and a positive + negative regression scenario. No source files were modified by this audit.

## Critical

### `TDI-C1` — `tiling` hire never installs tile drainage; it buys plain tillage

- **Evidence:** `machinery.ts#hire_contractor` maps `tiling → till` (`machinery.ts:1228`) and calls `applyFieldOperationCompletion` (`machinery.ts:1308`; booked path `coop-system.ts:389–397`). `crop-operations.ts#applyFieldOperationCompletion` till branch (`1091–1180`) writes residue, organic matter, compaction, lime, weed seedbank, P stratification, plough flag and `lastTillageDay` — never `field.drainage`, `tileInstalled`, `waterMm` or `TileSystem`. Every drainage benefit is gated on `tileInstalled === true` (`tile-drainage.ts:123, 210, 249, 272, 309`). The only writer is `field-work.ts#install_tile` (`948`) at 95000¢/ acre, posting to `structures` (`923–935`), while the hire posts only `contractor_expense` (`machinery.ts:1317–1329`, `coop-system.ts:480–492`). Agent pays the tile-installer premium and receives tillage; no blowout/outlet/drainage lifecycle can arise from the hire.
- **Fix:** In `src/farmbench/tools/registry/machinery.ts#hire_contractor` (near `1283–1309`) and `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (`389–397`), special-case `service === 'tiling'`: build a `TileSystem` (catalog/default via `tile-drainage.ts#DEFAULT_TILE_SYSTEM`), call `installTile(field.drainage ?? <empty FieldDrainage>, system)` (`tile-drainage.ts:95`) and write it to the named field; post the drainage capital to `structures` (mirroring `field-work.ts:923–935`) instead of, or in addition to, the plain till operation. Reject an already-tiled field (`field-work.ts:859–865`) and a frozen field (`:866–872`). Add `contractor_tile_waterlogging_relief` to `tile-drainage.ts` consumers so settlement reads persisted truth.
- **Positive regression:** `hire_contractor{service:'tiling',fieldId:'F-1',acres:20}` on an untiled field → `field.drainage.tileInstalled === true`, `effectiveDrainageMmPerDay > 0`, `structures` ledger debit, and the next Night `tileDrainageForSoilWater` reduces `soil.waterMm`.
- **Negative regression:** `service:'till'` on the same field leaves `tileInstalled === false`; a second `tiling` hire on an already-tiled field returns a validation rejection and does not double-post `structures`.

## High

### `TDI-H1` — Fractional `acres` reach the ledger as a non-integer cost and become a harness fault

- **Evidence:** `machinery.ts:1003–1009` checks `typeof acres`, positivity and `<= field.acres` but not `Number.isSafeInteger`; `lockedCostCents = ratePerAcre * acres` (`1130`, `1213`) can be fractional. `postLedgerEntry` → `validateEntries` throws `TypeError` on non-integer amount (`ledger.ts:389–407`, check at `402`); dispatcher classifies raw `TypeError` as `HARNESS_ERROR` with `harness:true` (`dispatcher.ts:1390–1406`, `tool-codes.ts:667–680`). The legacy no-service path *does* check integers (`machinery.ts:905–908`) — inconsistent.
- **Fix:** Add `!Number.isSafeInteger(acres)` to the guard at `src/farmbench/tools/registry/machinery.ts:1003–1009` (and validate `startDay`/`endDay` already covered at `1035–1064`), returning `VALIDATION_ERROR` with `{field:'acres', reason:'acres must be a positive safe integer'}`; quantize `lockedCostCents` via `Math.round` as defense in depth.
- **Positive regression:** integer `acres:20` books/settles with an integer `contractor_expense` posting and `harness:false`.
- **Negative regression:** `acres:20.5` returns `VALIDATION_ERROR`, leaves `state.scheduled` and ledger untouched, and records no harness error.

### `TDI-H2` — Honouring a booked window never awards +2 standing

- **Evidence:** `+2` exists only in the immediate path (`machinery.ts:1392–1406`, `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor job honoured')`). Night settlement `coop-system.ts#settleDueContractorBookings` (`402–515`) applies field effect and ledger but contains no `adjustReputation` call. The persona's path (book 9 weeks ahead with `startDay`/`bookOnly`) therefore can never build the reputation that `contractor-capacity.ts:385–400` uses to expand capacity; cancellation still loses 3 (`machinery.ts:1490`).
- **Fix:** In `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`, after the successful posting (`493–512`), call `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor booking honoured')` once, guarded by the same `NOTICE-CONTRACTOR-BOOKING-${item.id}` idempotency check (`417–418`).
- **Positive regression:** settle a due booking → contractor score +2 exactly once; the next `hire_contractor` sees the raised factor via `contractorContext`.
- **Negative regression:** cancelling the same booking yields −3 only and no +2; replaying the settle with the notice already present does not double-credit.

### `TDI-H3` — Advertised tile-installer premium buys the same effect as the cheap `till` service

- **Evidence:** `tiling` and `till` both map to operation `till` (`machinery.ts:1228, 1231`) and share `applyFieldOperationCompletion`. Quotes: `ceil(rateCents/10)` (`machinery.ts:1111, 1212`) → `tiling` 1200–3000¢/acre (`BASE_RATE_CENTS.tiling = 12000`, `contractor-capacity.ts:30`; cap 2.5× at `:68`) versus `till` 250–625¢/acre (`BASE_RATE_CENTS.till = 2500`, `:33`). The 5× premium yields no extra field state; a rational agent hiring `till` gets an identical result for ~20% of the cost. Until `TDI-C1` is fixed the premium is economically exploitable/misleading.
- **Fix:** Land `TDI-C1` so the premium buys a `structures` drainage asset; alternatively gate `tiling` behind `ENABLING_TOOL_REQUIRED` for `install_tile` (`machinery.ts:974–993`) so it cannot be sold as drainage. Add a state-derived price ceiling tying `tiling` to `tileInstallationCostCents` (`tile-drainage.ts:82–91`) rather than a free `BASE_RATE_CENTS` constant.
- **Positive regression:** with `TDI-C1` fixed, `tiling` quote exceeds `till` and the agent observes `tileInstalled` after paying it.
- **Negative regression:** hiring `till` never sets `tileInstalled`; a caller-supplied `rateCentsPerAcre` cannot reduce the quote floor (`machinery.ts:1115–1129`).

### `TDI-H4` — Discovery surfaces omit `tiling` from the shared/discoverable market

- **Evidence:** Prompt names `get_shared_market` for capacity + `contractorSource` (`npc_arena`/`seeded_regional_market`). `foundation.ts#sharedMarketReport` (`612–621`) returns only competitor summary — no capacity, no `contractorSource`. `contractorSource` is published by `advanced-systems.ts#get_competitors` (`1780–1813`, fields at `1808–1811`), but its `PUBLISHED_CONTRACTOR_SERVICES` (`111–117`) = till/plant/combine_harvest/spraying/hauling — **`tiling` absent**. The persona cannot discover this service's market source on the named surface.
- **Fix:** Add `'tiling'` to `PUBLISHED_CONTRACTOR_SERVICES` in `src/farmbench/tools/registry/advanced-systems.ts:111–117`; extend `sharedMarketReport` in `src/farmbench/tools/registry/foundation.ts:612–621` to include `contractorSource` and the per-service 8-week capacity (reusing `machinery.ts#contractorWeekQuote`/`contractorContext`), or document/expose a redirect tool name in the description at `foundation.ts:151–152`.
- **Positive regression:** `get_shared_market` returns `contractorSource` and a `tiling` capacity row; `get_competitors` lists `tiling`.
- **Negative regression:** when NPC arena is empty the source flips to `seeded_regional_market` and `tiling` remains listed (no service disappears with the source).

## Medium

### `TDI-M1` — Two published 8-week quote surfaces disagree once standing changes

- **Evidence:** `get_machinery_status` applies `contractorAdjustedRemainingPct`/`contractorContext` (`machinery.ts:206–233`) so reputation modifies capacity and rate; `get_contractor_market` uses raw `contractorWeekQuote` (`machinery.ts:856–869`) and computes `nextWeekWithCapacity` from unadjusted percentages. For score ≠ 50 the two readouts report different remaining capacity, quotes and next-available week.
- **Fix:** In `src/farmbench/tools/registry/machinery.ts:856–869`, build weeks with `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` and derive `quotedRateCents`/`nextWeekWithCapacity` from the adjusted series, matching `206–233`.
- **Positive regression:** a trusted installer (score 100) sees identical adjusted capacity/rates on both tools.
- **Negative regression:** a blacklisted installer (score 0) sees reduced capacity on both tools and a consistent `nextAvailableWeek`.

### `TDI-M2` — Daily observation omits quotes, booked share, crew-days, field/week, standing and outlet state

- **Evidence:** `Observation.contractor` (`observe.ts:1503–1513`, `observe-views.ts:2372–2384`) publishes only `id`, `dueDay`, `dueYearIndex`, `amountCents`, `npcContractorCapacityPct`; no 8-week quotes, `service`, `fieldId`, `weekIndex`, `crewDays`, `contractorScore`; `outletBlocked`/`outletControl` are absent from the field view (`observe.ts:535–540`). Standing is only on `get_contractor_market` (`machinery.ts:877–879`). Alerts (`profit-opportunities.ts:298–300`) do not name `install_tile` as the drainage prerequisite.
- **Fix:** Extend `contractorView` in `src/farmbench/engine/observe-views.ts:2372–2384` and the `Observation` type in `src/farmbench/engine/observe.ts:1503–1513` with `service/fieldId/weekIndex/crewDays/lockedCostCents/contractorScore/bookingsRemainingCapacityPct`, and add `outletBlocked`/`outletControl` to the field view at `:535–540`.
- **Positive regression:** observation alone lets an agent see a due `tiling` booking's field, week and locked cost and the installer's score.
- **Negative regression:** an unbooked farm sees empty/zeroed fields without throwing; truncation still keeps severity-first entries.

### `TDI-M3` — Contractor-branded job wears and fuels an owned machine

- **Evidence:** Immediate path sets `machineId:'CONTRACTOR'` on the work order (`machinery.ts:1292, 1375`) yet at `1330–1368` selects the first available owned machine, applies `applyMachineWear` (`1344`) and posts a fuel bill (`1355–1367`). The booked/Night path (`coop-system.ts:280–318`) does not do this — asymmetric treatment of the same service. Labour is correctly excluded (`labor-system.ts:641` skips `'CONTRACTOR'`).
- **Fix:** In `src/farmbench/tools/registry/machinery.ts:1330–1368`, skip owned-machine wear and fuel when `operation` came from a contractor service (or gate behind a config flag), keeping only the contractor-expense posting; align with `coop-system.ts#contractorBookingFieldEffect`.
- **Positive regression:** a `tiling` hire leaves owned-machine condition and fuel unchanged and posts only `contractor_expense`.
- **Negative regression:** an owned-machine `till` work order (non-contractor) still posts wear and fuel as today.

### `TDI-M4` — Published base/ceiling are 10× the per-acre amount actually charged

- **Evidence:** `BASE_RATE_CENTS.tiling = 12000` and 2.5× cap = 30000 (`contractor-capacity.ts:30, 68`), but the quote charged per acre is `ceil(rateCents/10)` = 1200–3000 (`machinery.ts:1111, 1212`) and `lockedCostCents = ratePerAcre*acres` (`1130`). An agent reading the published rate curve expects ~$120–300/acre but is charged ~$12–30/acre. The `/10` is the documented convention in the prompt, so this is a unit-advertising mismatch, not a rate-curve arithmetic error.
- **Fix:** Either publish the per-acre charge as `rateCents` directly (remove `/10` at `machinery.ts:1111, 1212`) or relabel the constants in `src/farmbench/engine/contractor-capacity.ts:25–36, 67–68` and the quote fields as "cents per 10-acre contractor unit" and surface `quotedCentsPerAcre` explicitly in the status output.
- **Positive regression:** `get_machinery_status.quotes[tiling].quotedRateCentsPerAcre` equals the amount per acre actually debited at settlement.
- **Negative regression:** the 2.5× ceiling still caps the curve; overpaying remains caller-optional and never mints cash.

## Low

### `TDI-L1` — Prompt-named symbols and display name do not exist

- **Evidence:** `hireContractorToolEntry`, `getContractorMarketToolEntry` are not exported; the entries are inline objects in `machinery.ts#machineryToolEntries` (`180`, orders 71.9/72). `CONTRACTOR_SERVICES` (`machinery.ts:92–102`) is a private bare ID list with no display name; `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS` are module-private in `contractor-capacity.ts` (26–65) while only `CONTRACTOR_RATE_CEILING_MULTIPLE` (68) and `CONTRACTOR_CANCELLATION_PCT` (71) are exported. No "Tile drainage installation" string exists in tools/catalog.
- **Fix:** Export named `hireContractorToolEntry`/`getContractorMarketToolEntry` from `src/farmbench/tools/registry/machinery.ts` and re-use them inside `machineryToolEntries`; export the four constant maps from `src/farmbench/engine/contractor-capacity.ts`; add a `CONTRACTOR_SERVICE_LABELS` map with `tiling: 'Tile drainage installation'`.
- **Positive regression:** named imports resolve from both barrel entry points and the label appears in the status output.
- **Negative regression:** adding named exports leaves `TOOL_REGISTRY` names/order/hashes unchanged (no duplicate registration; `registry.ts:432–441` still passes).

### `TDI-L2` — `get_machinery_status` mixes raw `bookedCrewDays` with adjusted `remainingCapacityPct`

- **Evidence:** `machinery.ts:206–233` spreads `base` (whose `bookedCrewDays` comes from raw `contractorWeekQuote`, `contractor-capacity.ts:234–237`) but overwrites `remainingCapacityPct` with the reputation-adjusted value (`214–223`). The displayed booked share is therefore not the share implied by the displayed remaining capacity.
- **Fix:** In `src/farmbench/tools/registry/machinery.ts:206–233`, either compute `bookedCrewDays` from `adjusted` remaining percent or add `seededBookedCrewDays` alongside an adjusted `bookedCrewDays`.
- **Positive regression:** `poolCrewDays - bookedCrewDays` is consistent with `remainingCapacityPct` for score 0/50/100.
- **Negative regression:** neutral standing (50) reproduces today's numbers exactly.

### `TDI-L3` — The 9-week scan is not exposed by any read tool

- **Evidence:** `bookContractor` scans 9 weeks internally (`contractor-capacity.ts:303–315`) and returns `nextAvailableWeek` only on a failed hire (`machinery.ts:1107, 1208`). All read tools publish 8 weeks (`machinery.ts:208, 854`), and `get_contractor_market` returns an 8-week `nextWeekWithCapacity` (`860–868`). The agent cannot plan a 9-week-ahead off-peak slot without a failing call.
- **Fix:** Raise `weekCount` to 9 in `src/farmbench/tools/registry/machinery.ts:854` (and 208 for consistency), or add an explicit `scanWeeks` argument with a 9-week default to `get_contractor_market`.
- **Positive regression:** a 9-week read returns a non-null slot when week 38 is exhausted.
- **Negative regression:** with all 9 weeks full, `nextWeekWithCapacity` returns null and no mutation occurs.
