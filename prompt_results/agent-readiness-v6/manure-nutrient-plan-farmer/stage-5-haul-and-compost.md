# Stage 5 — Haul and compost

Goal: export surplus at freight rates, turn manure into cured compost, and apply the
finished product through the shared soil-amendment path without losing or double-counting
mass or dollars.

## Surface (source-verified)

| Tool / action | Phase | Handler → engine | Evidence |
|---|---|---|---|
| `manage_manure action=haul` \| `sell` | `M/A/E` | `manureStorageToolEntries` → `haulManure` | source-verified |
| `manage_manure action=pile` | `M/A/E` | → `buildCompostPile` | source-verified |
| `manage_manure action=turn` | `M/A/E` | → `turnCompost` | source-verified |
| `manage_manure action=apply` | `M/A/E` | → `applyFinishedCompost` → `applySoilAmendment` | source-verified |
| `sell_bulk_lot` | `M/A/E` | `manure.ts` → `sellBulkLot` | source-verified |

## Haul / sell (source-verified)

`haulManure(state, facilityId, kg, distanceKm, clock, sell, priceCentsPerKg)`:

- Validates facility, integer `kg ≥ 1`, `kg ≤ facility.levelKg` (the facility level is the
  stored-mass authority, not the herd pool), `distanceKm ≥ 0`, `priceCentsPerKg ≥ 0` when
  selling, and the per-crop-year cap `MAX_MANURE_HAULS = 24` (`haulsForYear`).
- `loads = ceil(kg / MANURE_KG_PER_LOAD)` where `MANURE_KG_PER_LOAD = round(TRUCK_PAYLOAD_LB × 0.45359237)`.
- `costCents = freightCostCents(distanceKm, loads)` (185 cents/km/load).
- `revenueCents = round(kg × priceCentsPerKg)`. Price comes from the catalog product
  `manure` when its base_price unit is `kg`, else `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2`.
- Requires `cash + revenue ≥ cost` (`INSUFFICIENT_FUNDS`); `pay()` posts the freight debit
  and the revenue credit; adds a `ManureHaulRecord`.
- `sell` also mints a zero-book-value inventory lot `L-MANURE-...` with `saleSettled: true`.
  `sell_bulk_lot` checks that flag and retires the lot to zero quantity without a second
  cash credit; a repeat reports `ALREADY_SETTLED`. Caller price overrides are rejected.

`manage_manure action=sell` therefore **is** the sale: `sell_bulk_lot` only consumes the
already-paid lot. There is no path that substitutes `sell_bulk_lot` for a non-existent
manure lot (`UNKNOWN_ID`).

## Compost (source-verified)

- `buildCompostPile`: requires integer `feedstockKg ≥ 1` and ≤ `facility.levelKg`;
  cap `MAX_COMPOST_WINDROWS = 12`; `dominantManureSpecies(state)` picks the feedstock
  profile from herd `manureKg`; `removeManureFromPool` + `drawManureFromStorage(...,
  'windrowFeed')`; windrow stores `finishedKg = floor(feedstockKg × 0.55)`, `lostKg` the
  remainder, `turnCount 0`, `cured false`, `labourHours 0`, `builtYearIndex/Day`.
  The tool charges `COMPOST_TURN_LABOUR_HOURS` (1.5) owner hours (with an
  `OWNER_HOURS_EXCEEDED` gate naming `end_day`).
- `turnCompost`: refuses `cured` (`ALREADY_CONTAINED`) and requires ≥ 7 days since the last
  turn (`PREREQUISITE`); increments `turnCount`; the tool charges 1.5 owner hours.
- `advanceManureStorageNight` marks `cured` once `turnCount ≥ 3` and age ≥ 60 days, booking
  `COMPOST_CURE_LABOUR_HOURS` (2) × loaded wage once.
- `applyFinishedCompost(state, windrowId, fieldId, clock, seed)`:
  - Requires `windrow.cured` (`NOT_READY`), live field (`UNKNOWN_FIELD`), a nutrient
    profile for the feedstock species (`UNSUPPORTED` — rejects before charging).
  - Calls `applySoilAmendment(state, fieldId, 'compost', clock)`; an out-of-window stage
    (`flowering`/`grain_fill`/`mature`) returns `OUT_OF_WINDOW`.
  - Applies the same state-derived setback and winter gates as `apply_manure` (winter AU
    comes from `manureStorageAnimalUnits`, variance from state), scaling
    `calculateManureNutrients(finishedKg, immediate_incorporation)` by `efficacyFactor`.
  - Removes the windrow; returns `{id}` only from the tool (F-06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — all four actions in one closed schema | Pass | `allOf` branches for `haul`/`sell`/`pile`/`turn`/`apply` |
| Reachable — hunting a lot needs an existing facility/windrow | Pass | `NOT_FOUND` / `INSUFFICIENT_INVENTORY`; no fabricated lot |
| Executed — freight and lot settlement | Pass | `haulManure` posts via `pay`; `saleSettled` lot retired by `sell_bulk_lot` |
| Effective — feedstock drawdown, cured gate, amendment routing | Pass | ledger increments; cured rule; `applySoilAmendment` |
| Observable — economics in response | Partial | haul returns price/freight/revenue; `apply` returns only `id` (F-06) |
| Settled — loads and mass agree | Pass | whole-kg validation; mass ledger |
| Repeatable — per-year cap | Pass | `haulsForYear` filter + cap; 12 windrows max |

## Outcome

Functionally complete, with three defects worth fixing: the compost amendment double-credits
nutrients and charges the retail price per acre (F-08), `dominantManureSpecies` falls back
to beef after the herd pool drains (F-09), and `apply` hides cost/nutrient results (F-06).

Evidence classes: `source-verified`; runtime behaviour not re-probed.

