# Stage 1 - Identity and acquisition: a bounded enterprise, not a species

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `build_fish_pond`, `stock_fish_pond` in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (fish pond orders 149-152.7) | source-verified | pass |
| Reachable | `animal-enterprises.ts#buildFishPond` requires pond acreage to match the field and refuses crops/pending work | source-verified | pass |
| Executed | `POND_CAPITAL_CENTS_PER_ACRE = 400000`, `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `MAX_FISH_PONDS = 20`, `MAX_FINGERLINGS_PER_ACRE = 500` | source-verified | pass |
| Effective | Fish is absent from `ANIMAL_IDS`; no livestock purchase path acquires it | source-verified | pass |
| Observable | Pond status readout with oxygen/disease/health alerts | source-verified | pass |
| Settled | Pond capital is a structure asset in NAV (`pondStructureConditionCents`) | source-verified | pass |

**Verdict.** Pass at source for a bounded, priced enterprise.
