# Stage 1 - Identity and acquisition

## Verdict

**Fully functional.** Fish is a bounded enterprise, not a catalog species; `build_fish_pond` is the acquisition path, the 20-pond cap is enforced at build and the per-acre stocking cap at stock, and pond capital is a NAV structure.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | Seven livestock/markets tools: `build_fish_pond` (149), `create_fish_harvest_work_order` (149.5), `stock_fish_pond` (150), `harvest_fish_pond` (151), `sell_fish` (152, domain `markets`), `get_fish_pond_status` (152.5), `manage_fish_pond` (152.6), `advance_aquaculture_night` (152.7, read-only) | `src/farmbench/tools/registry/crop-animal-expansion.ts` | source-verified |
| Not a species | `ANIMAL_IDS` has no `fish`; no livestock purchase can acquire it | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Catalog/economics | `POND_CAPITAL_CENTS_PER_ACRE = 400_000`, `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `MAX_FISH_PONDS = 20`, `MAX_FINGERLINGS_PER_ACRE = 500`, `FISH_GROWTH_DAYS = 120`, `FISH_LB_PER_FINGERLING = 1.5` | `src/farmbench/engine/animal-enterprises.ts` | source-verified |
| Reachable | Build needs an owned field, an unoccupied field (no crop/perennial/other enterprise/pending work), acres equal to the field, cash for `acres * 400,000c` and fewer than 20 ponds | `buildFishPond`, `fishPondFieldBuildBlock` | source-verified |
| Executed | Build writes a `FishPondState`, appends a `structures[]` entry (condition 100, resale = capital) and posts `equipment` debit / `cash` credit | `buildFishPond` | source-verified |
| Capacity | The 21st pond is `POND_LIMIT_REACHED`; stocking above `floor(acres*500)` is `FINGERLING_CAP_EXCEEDED` | `buildFishPond`, `stockFishPond` | source-verified |
| Effective | Pond capital enters NAV through the structures bucket (condition-adjusted resale basis), not the aquaculture state | `src/farmbench/engine/scoring.ts` (structures), `structureNavBasisCents` | source-verified |
| Observable | Build returns `pondId`, acres and `enablingTool: stock_fish_pond`; status lists every pond with economics | `buildFishPond` tool entry, `get_fish_pond_status` | source-verified |
| Durable | Ponds live in `extendedSystems.aquaculture.ponds`; invariants validate pond fields | `src/farmbench/engine/state/invariants-extra.ts` | source-verified |

## Trace

The enterprise is deliberately outside the herd system: no animal id, no housing cap, no livestock buy path. Acquisition is a capital project on an owned field: cash becomes a pond structure (an asset with resale value and wear), and the pond reserves the whole field. The two ceilings are separate: 20 ponds at build, 500 fingerlings/acre at stock. Both reject with specific codes.

## Findings

None specific to this stage.
