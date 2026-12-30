# Stage 01 — Identity, catalog and acquisition

## Scope

Catalog id `swine`, display name `Swine`, acquisition 30,000¢/head, 0–100 head
ceiling, ≤8 sows; `parseAnimalCatalog`; `ANIMAL_IDS`; `buy_livestock` schema;
`HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS`; guide/status; `swine_finish` alias;
the three swine manure facilities.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | one `buy_livestock` registration; `ANIMAL_IDS` includes `swine`; schema has `species`, `head`, `housing`, `housingId`, `facilityId`, `daysBred`, etc. |
| Reachable | Pass | source-verified | `buy_livestock` phase `M/A/E`, no domain prerequisite; `get_livestock_guide` phase `*` |
| Executed | Pass | source-verified | `buyLivestock` validates, charges catalog price + 3-day starter feed, writes ledger + herd |
| Effective | Partial | source-verified | species cap 100 enforced across herds; 8-sow clamp persists; facility capacity checked at buy; facility capacity not read by tick/welfare |
| Observable | Pass | source-verified | guide publishes ration/cycle/gestation/facilities/forecast; herd status publishes weights, capacity, breeding |
| Settled & durable | Pass | source-verified | balanced ledger posting; herd value on NAV; invariant guards sowHead ≤8 |
| Repeatable | Partial | source-verified | second purchase merges into existing herd; economic inversion blocks profitable repeat (see SW-03) |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Tool / schema | `buy_livestock` species union from `ANIMAL_IDS` (no aliases), `head` integer ≥1, optional `housingId`/`facilityId` | `src/farmbench/tools/livestock/livestock.ts:145-180` | source-verified |
| Registration / availability | single registry entry; phase `M/A/E`; no `prerequisite`/`available` | `livestockToolEntries` | source-verified |
| Handler | species lookup, min-batch (none for swine), cap 100, housing struct capacity, sow clamp ≤8, catalog `purchase_age_days`, catalog `purchase_price_cents_per_head`, 3-day reserves | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1943-2420` | source-verified |
| Engine mutation | herd row created/merged; `sowHead`, `valueCents`, `daysSinceBirth`, starter feed/water reserves; movement row appended | `buyLivestock` | source-verified |
| Scheduler / Night | none required for purchase; `advanceHerdForTick` ages herd and ticks growth | `src/farmbench/engine/livestock-tick.ts:advanceHerdForTick` | source-verified |
| Persisted state / invariants | `HerdState.sowHead` clamped; `assertLivestock` rejects `>MAX_SOW_HEAD` (8) and non-finite/negative reserves | `src/farmbench/engine/state/invariants-livestock.ts:539-560` | source-verified |
| Observation / alert | `get_livestock_guide` publishes ration, `cycle.gestationDays` (114), swine facilities, forecast; `get_herd_status` provides capacity, `speciesWeights`, breeding, welfare | `livestockGuide`, `observe-views.ts` | source-verified |
| Ledger / NAV | `postLedgerEntry` debit `livestock`, debit `inventory` (starter feed), credit `cash`; herd value enters NAV via `livestockNavValueCents` | `registry-livestock-sales.ts:2266-2282`, `scoring.ts:892` | source-verified |
| Catalog | `animals.json` swine: `units:"0-100 (0-8 sows)"`, `feed:[cattle-grain,soy-meal,fodder-roots,mineral-mix]`, `cycle:"114 d gestation"`, `daily_feed 2.5`, `daily_water 8`, `daily_manure 1.5`, `purchase_price 30000`, `purchase_age_days 180`; facilities 1000/2400/3500 head, 0.4/0.4/0.1 AU | `src/farmbench/catalog/data/animals/animals.json:96-203` | source-verified |
| Parser | `parseAnimalCatalog` validates unique animal ids, unique facility ids, facility species reference | `src/farmbench/catalog/animals.ts:15-50` | source-verified |

## Findings

- **SW-05 (Medium)** — facility `design_head_capacity` (1000/2400/3500) is
  checked only at acquisition and never read by the tick or `herdWelfare`
  (which always divide by `HERD_HOUSING_CAPS.swine = 100`). Facilities have no
  cost.
- **SW-06 (Low)** — `swine_finish` / `pig` / `hog` resolve in
  `SPECIES_ID_ALIASES` but `buy_livestock`'s provider schema accepts only
  `ANIMAL_IDS`, so an agent calling the prompt alias gets `VALIDATION_ERROR`.
- **SW-07 (Low)** — an unknown `housingId` is silently ignored (only
  `facilityId` is rejected with `UNKNOWN_ID`).
- **SW-03 (High, economic)** — `purchase_price_cents_per_head` 30,000 exceeds
  the animal's best-case outlet gross (SW-03 in findings-and-fixes).
- **SW-04 (Medium)** — `purchase_age_days: 180` places bought swine past the
  120-day curve endpoint (`weightAtAgeKg('swine', 180)` ≈ 146 kg).

## Verdict

**Exposed, reachable and durably settled; effective with gaps.** Identity,
100-head cap, 8-sow clamp and catalog price are live; facility capacity,
aliases and purchase-age semantics need fixes (SW-03/04/05/06/07).

