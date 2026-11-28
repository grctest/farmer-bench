# Stage 1 — Identity, catalog and acquisition

**Verdict: Mostly functional** (DC-04 EPD naming drift). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `dairy_cow`/`Dairy cow`, 200000¢/head, 6–40 head | `catalog/data/animals/animals.json`, `livestock-constants.ts:57`, `registry-livestock-sales.ts:1315/:1332` | source-verified |
| `parseAnimalCatalog`, `ANIMAL_IDS` include `dairy_cow`; freestall/parlor facilities | `catalog/animals.ts:17`, `catalog/schemas.ts`, `catalog/data/facilities` | source-verified |
| `buy_livestock` head/facility schema; caps enforced | `tools/livestock/livestock.ts:99`, `registry-livestock-sales.ts:1426-1504` | source-verified |
| `sire-dairy-001` milk 1200/fat 45/protein 38 (`_lb`) reaches `selectionIndex` | `catalog/data/genetics/genetics.json:5-15`, `livestock-genetics.ts:237` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` with `speciesId`, `head`, `housing`; `get_livestock_guide` publishes lactation/gestation/dry period/ration/forecast.
- **Registration/availability:** one livestock-domain entry; empty farm can buy.
- **Handler:** `buyLivestock` (`registry-livestock-sales.ts:1403`) checks min 6 (`1332`), cap 40 (`1315`), facility headroom before ledger.
- **Engine mutation:** `createLivestockSystem`; stable ids; ledger debit/credit.
- **Scheduler/Night:** ticks via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** herd row + genetics merit; `state/invariants.ts:104`.
- **Observation/alert:** post-purchase herd status; no pre-purchase tank/stall brief (DC-05).
- **Ledger/NAV:** 200000¢/head once; herd value in `engine/scoring.ts`.
- **Exact symbols:** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1315`; `selectionIndex` `livestock-genetics.ts:237`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Distinct species, price, caps enforced (pass). Genetics merit persists and affects later lactations (pass); EPD unit naming drift (DC-04, low).
