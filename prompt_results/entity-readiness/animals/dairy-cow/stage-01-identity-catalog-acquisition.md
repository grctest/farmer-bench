# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `dairy_cow`/`Dairy cow`, 200000¢/head, 6–40, 22 kg feed, 80 L water, 25 product units, 25 kg manure | `src/farmbench/catalog/data/animals/animals.json:114-131` | source-verified |
| `parseAnimalCatalog`, distinct species | `src/farmbench/catalog/animals.ts:17` | source-verified |
| Buy caps 6–40 | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1332-1337`, `:1458-1485` | source-verified |
| `sire-dairy-001` milk_lb 1200, fat_lb 45, protein_lb 38 | `src/farmbench/catalog/data/genetics/genetics.json:4-22` | source-verified |
| Provider-visible `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts:99` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` accepts `species`, `head`/`headCount`, `housing`/`housingId`; no caller age/bred flags (`registry-livestock-sales.ts:1512-1519` ignored args).
- **Registration / availability.** Single registry entry, no availability predicate, provider-visible.
- **Handler.** `buyLivestock` (`:1403`) canonicalizes `dairy`/`dairy_cow`, enforces min 6/max 40, resolves 200000¢ from catalog, posts balanced ledger, creates stable herd record and genetics rows.
- **Engine mutation.** `createLivestockSystem`/`advanceHerdForTick` consume the new herd.
- **Scheduler/Night.** Synchronous purchase; Night systems run through `runTick`.
- **State + invariants.** Herd row with lactation/SCC/tank fields; `assertStateInvariants` (`state/invariants.ts:104`).
- **Observation / alert.** `get_livestock_guide`/herd status publish lactation, gestation, dry period, ration and forecast.
- **Ledger / NAV.** Debit livestock/credit cash; NAV includes herd value (`scoring.ts`).
- **Exact source symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1315`; `sire-dairy-001` `genetics.json:5`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Genetics: `sire-dairy-001` EPDs are stored with `_lb` suffixes and are consumed through `resolveCalvingGenetics`/`selectionIndex` (`livestock-genetics.ts:237`, `:325-350`) — DC-04 (Low, naming drift only).
- Over-capacity/unfunded purchases rejected before mutation. Pass.
