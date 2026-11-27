# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `swine`/`Swine`, 30000¢/head, `0-100 (0-8 sows)`, 2.5 kg feed, 8 L water, 1.5 kg manure | `src/farmbench/catalog/data/animals/animals.json:95-113` | source-verified |
| `parseAnimalCatalog` distinct species | `src/farmbench/catalog/animals.ts:17-29` | source-verified |
| `ANIMAL_IDS` includes `swine` | `src/farmbench/catalog/schemas.ts` | source-verified |
| Buy cap 100 and min 1; 8-sow cap clamped from head, not caller | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1315-1324`, `:1458-1485`, `:1520-1524` | source-verified |
| `swine_finish` alias → `swine` | `registry-livestock-sales.ts:1360-1367` | source-verified |
| Three facility rows distinct | `animals.json:169-303` (`facility_swine_finisher_small`, `_commercial`, `_nursery_standard`) | source-verified |
| Provider-visible schema/registry | `src/farmbench/tools/registry.ts:578/:714/:736/:802` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` with `species`, `head`/`headCount`, `housing`/`housingId`, optional `sows` (ignored as a caller lever at `:1512-1519`).
- **Registration / availability.** Single livestock-domain registration; callable from empty farm.
- **Handler.** `buyLivestock` (`:1403`) canonicalizes alias, checks catalog price 30000, integer head, species cap 100, housing headroom, clamps sows to `MAX_SOW_HEAD=8` (`livestock-constants.ts:19`), posts balanced ledger and creates stable ids.
- **Engine mutation.** `createLivestockSystem`/tick in `engine/livestock.ts`, `engine/livestock-tick.ts`.
- **Scheduler/Night caller.** Synchronous acquisition; Night ticks consume the herd.
- **Persisted state + invariants.** Herd row + `assertStateInvariants` (`state/invariants.ts:104`) and `assertLivestock` bound sows/head.
- **Observation / alert.** `get_livestock_guide`/herd status publish ration/growth/forecast (tool registry foundation/depth reads).
- **Ledger / NAV.** Debit livestock/credit cash; NAV includes herd value (`engine/scoring.ts`).
- **Exact source symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1315`; `MAX_SOW_HEAD` `livestock-constants.ts:19`; `canonicalSpeciesId` `:1360`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Alias `swine_finish` resolves to the same species/growth track (`SPECIES_GROWTH_CURVES.swine` at `livestock-growth.ts:75-86`); it does not overwrite a distinct nursery/sow entry. Pass (SW-02 notes no distinct species).
- Facilities are distinct resolvable rows with their own capacities/costs; buy-side uses generic housing headroom, facility-specific cap is an additional guarded branch (`:1486-1504`).
- Over-capacity/unfunded purchases rejected before mutation. Pass.
