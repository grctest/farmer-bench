# Stage 3 — Hauling, composting and land return

**Verdict: Partially functional (source-verified).**

Hauling, compost construction/turning and finished-compost field return are wired and mass-balanced. Deficiencies: on-farm compost is charged the commercial per-acre compost price (MMP-08), a second same-day windrow application bypasses that charge (MMP-03), and stored mass cannot be spread by `apply_manure` after the herd pool empties (MMP-09).

## Evidence matrix

| Capability | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Haul / sell | `haulManure` (`src/farmbench/engine/manure-storage.ts:741`) | integer `kg >= 1`, `kg <= facility.levelKg`, non-negative `distanceKm`, per-year haul cap `MAX_MANURE_HAULS = 24` (`:111`, `haulsForYear` `:727`), freight from `freightCostCents` (`freight.ts:47`, 185¢/km/load), sale price from catalog `manure` (2¢/kg) or `MANURE_PROVISIONAL_CENTS_PER_KG` (1.2¢), one ledger post via `pay`, optional already-settled lot | `source-verified` |
| Haul tool | `manage_manure action=haul|sell` (`registry/manure-storage.ts:263`) | passes `action === 'sell'`, `priceCentsPerKg` from catalog or provisional; returns `priceSource` | `source-verified` |
| Settled lot handling | `sellBulkLot` (`src/farmbench/tools/registry/manure.ts:49`) | a `saleSettled` lot is retired with revenue 0; repeat returns `ALREADY_SETTLED` | `source-verified` |
| Build windrow | `buildCompostPile` (`manure-storage.ts:856`) | requires `feedstockKg` integer `<= facility.levelKg`, `<= 12` windrows, draws pool+storage, `finishedKg = floor(feedstockKg × 0.55)` (`COMPOST_FINISHED_SHARE` `:102`), species from `dominantManureSpecies` | `source-verified` |
| Turn windrow | `turnCompost` (`manure-storage.ts:930`) | rejects cured (`ALREADY_CONTAINED`) and <7-day re-turn (`PREREQUISITE`); increments `turnCount`, books 1.5 h `labourHours` | `source-verified` |
| Cure | `advanceManureStorageNight` (`manure-storage.ts:635-681`) | cures when `turnCount >= COMPOST_TURNS_REQUIRED (3)` and age `>= COMPOST_CURE_DAYS (60)`; books cure labour once via `pay(..., 'labor')` | `source-verified` |
| Finished compost application | `applyFinishedCompost` (`manure-storage.ts:979`) | requires `cured`, known field, species profile, then delegates to `applySoilAmendment(state, fieldId, 'compost', clock)` and re-checks setback/winter gates before `applyNutrients` | `source-verified` |
| Amendment charge | `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:222`) | uses shipped `soil_amendment.json` price 4,200¢/acre for `compost`; caps 6 amendment records per field; same-day same-id returns `{ ok: true, state unchanged, costCents: 0 }` | `source-verified` |
| Soil mutation | `applyNutrients` (`src/farmbench/engine/soil.ts`) | mutates `field.soil` N/P/K scaled by `efficacyFactor` | `source-verified` |
| Windrow invariant | `assertManureStorageState` (`invariants-extra.ts:1500`) | windrow `facilityId` must be live, `feedstockKg >= 1`, `finished+lost == feedstock` (±1), windrow feed ≤ ledger | `source-verified` |

## Mass balance trace

- `buildCompostPile`: `drawManureFromStorage(..., 'windrowFeed')` increments `massLedger.windrowFeedKg`; `windrow.feedstockKg` is recorded; `finishedKg + lostKg == feedstockKg`.
- `turnCompost`: mass unchanged; `labourHours` accumulates.
- Cure: `finishedKg`/`lostKg` already fixed; curing books `COMPOST_CURE_LABOUR_HOURS` (2 h) × wage once (guarded by `curedOnYearIndex`).
- `applyFinishedCompost`: removes the windrow row, adds N/P/K computed from `finishedKg` (not feedstock), leaves `massLedger` untouched (already booked at feed time). Mass is therefore accounted once.
- `applySoilAmendment` additionally charges `field.acres × 4,200¢` cash and adds an amendment record (uptake 1.04, N credit 18 kg/ha).

## Economics (40-acre opening field)

- `applyFinishedCompost` charges `40 × 4,200 = 168,000¢` ($1,680) of cash for a windrow made on farm, plus the amendment record caps further applications at 6 per field. This is a commercial compost purchase price, not a spreading cost — **MMP-08**.
- Sale: full 22,680 kg load at 2¢/kg = 45,360¢; 10 km freight = 1,850¢ → +43,510¢. With 60 layers (548 kg/yr) the lot never fills a truckload, and a 500 kg haul costs 1,850¢ to earn 1,000¢.

## Findings

- **MMP-03 (High):** a second cured windrow applied to the same field on the same day bypasses the 4,200¢/acre amendment charge. `applySoilAmendment` returns `ok` with unchanged state on the idempotency hit, but `applyFinishedCompost` ignores that and still applies the windrow's nutrients and consumes the windrow.
- **MMP-08 (Medium):** on-farm compost is charged the commercial per-acre price (4,200¢ × field.acres) with no mass basis, making land return cost-inverted relative to `apply_manure`.
- **MMP-09 (Medium):** `apply_manure` validates `manureKg <= herd.manureKg` first, so stored facility mass is stranded for land return when the herd is sold; only haul or compost reach it.
