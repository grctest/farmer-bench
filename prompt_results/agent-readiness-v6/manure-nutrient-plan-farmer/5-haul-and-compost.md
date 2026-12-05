# Stage 5 — Haul and compost

Gate verdict: **Partially functional** (source-verified). Feedstock drawdown, cured-state, species-profile compost application, and settled-lot handling are live; haul freight is caller-settable to zero and finished compost is re-charged as a purchased amendment.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_manure action=haul|sell` M/A/E | `manureStorageToolEntries` order 19.1 | `haulManure(state,facilityId,kg,distanceKm,clock,sell,price)` | pool+facility debit, haul record, settled lot mint (sell) | none | `hauls[]`, inventory `saleSettled:true` lot | result freight/revenue/net | `pay(...,'storage',revenue)` net cash | `tools/registry/manure-storage.ts:174-214`; `engine/manure-storage.ts:742-853 haulManure` | source-verified | Executed, **Effective ✗ freight (MF-A)** |
| `action=pile` | same | `buildCompostPile` | pool+facility debit, windrow (55% finished) | cure in `advanceManureStorageNight` | `windrows[]` | status windrows/cured | owner-hours only at tool layer | `engine/manure-storage.ts:856-924` | source-verified | Executed |
| `action=turn` | same | `turnCompost` (≥7d between turns) | turnCount++ | — | windrow | `turnDue` alert | none at turn; cure-labour lump at Night | `engine/manure-storage.ts:926-973` | source-verified | Executed~ |
| `action=apply` | same | `applyFinishedCompost` → `applySoilAmendment(state,field,'compost')` then direct nutrients | windrow removed, amendment record, soil nutrients | none | field amendments+soil | result nutrients/efficacy | **catalog compost cash charge** | `engine/manure-storage.ts:975-1111`; `engine/soil-amendments.ts:221-376` | source-verified | Executed, **Settled ✗ double-charge (MF-E)** |
| `sell_bulk_lot` M/A/E order 19.2 | `manureToolEntries` | `sellBulkLot` settled-lot branch retires at 0 revenue | qty→0 on settled lot | none | inventory | `ALREADY_SETTLED` on repeat at qty 0 | no second credit | `tools/registry/manure.ts:43-85 sellBulkLot` | source-verified | Effective ✓ |

## Trace

- Haul economics (MF-A): tool reads `distanceKm = numberArg(input,'distanceKm',0)` and price from catalog `manure` kg product else provisional 1.2c/kg. `haulManure` validates `distanceKm>=0` finite only; `freightCostCents(distanceKm,loads)=round(distanceKm×loads×rate)` (`engine/elevator.ts:105-118`). **Omitting `distanceKm` ⇒ freight 0 ⇒ `netProceedsCents = revenue`.** No destination/state-derived distance exists in the handler. Prompt's "freight-derived" therefore fails for a correct-by-schema agent.
- Guards that do hold: safe-integer kg ≥1, ≤ facility level **and** ≤ herd pool, 24 hauls/year (`haulsForYear`), cash+revenue ≥ freight when freight>0, pool-draw verified before commit.
- Settled lot: sell mints `quantity:kg, valueCents:0, saleSettled:true` (`:831-841`) — prompt warning "do not substitute sell_bulk_lot without proving lot exists" is honoured by the settled branch; unsold generic kg lots can still be bulk-sold at catalog price (separate path, lien-checked).
- Compost: `buildCompostPile` requires facility level + herd pool, species = `dominantManureSpecies`, finished = floor(55%). `turnCompost` 7-day gate uses `(lastTurnYearIndex ?? 0)*365+lastTurnDay` while pile sets `lastTurnDay` but not year — piles built in year ≥1 can be first-turned immediately (MF-I, Low).
- `applyFinishedCompost`: requires `cured`, calls `applySoilAmendment` **without** `requireInventory`/catalog — so unless an acre-denominated `compost` inventory lot exists, it cash-charges catalog price × acres (plus possible over-application penalty) for compost the farm already grew, records a purchased-amendment record, then additionally applies species-profile nutrients scaled by setback/winter efficacy (`:1056-1088`). If `calculateManureNutrients` returns null, windrow is still removed and charge stands with no nutrients (MF-E). Same-day repeat purchased-compost application makes `applySoilAmendment` idempotent-ok at cost 0 while still consuming the windrow (edge case).
- MF-07 routing itself verified: setback/winter gates + feedstock species profile applied (not hardcoded beef).

## Gate assessment

Exposed ✓, Executed ✓, Effective ~ (mass/species truth real; freight truth absent), Settled ~ (haul net posts once; compost cash double-charge), Observable ✓ (`manureAlerts` cured/turn_due).
