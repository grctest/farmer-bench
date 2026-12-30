# Stage 01 — Identity, catalog and acquisition

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | Catalog row exists: `feedlot` / `Feedlot`, units `0-60`, feed `[cattle-grain, hay, silage]`, products `[graded-carcass, manure]`, 120000¢/head, 10 kg feed, 40 L water, 20 kg manure | source-verified | `src/farmbench/catalog/data/animals/animals.json:60-79` | Pass |
| Exposed | Catalog loads and validates; duplicate IDs and facility→species references rejected | source-verified | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | Pass |
| Exposed | Exactly one `buy_livestock` registration; provider-visible; domain `livestock`; phase `M/A/E` | source-verified | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81.1) | Pass |
| Exposed | `beef_feedlot` advertised as an alias in the tool description | source-verified | `livestock.ts:150` description | Pass (advertised) |
| Reachable | `beef_feedlot` resolves to `feedlot` | source-verified | `calibrated-livestock.ts#SPECIES_ID_ALIASES` | **Fail — FL-01** |
| Reachable | `buyLivestock` requires livestock domain? No — buy is the entry tool and is always listed | source-verified | `tools/registry.ts#availableToolsForState` (not in `LIVESTOCK_ONLY_TOOLS`) | Pass |
| Executed | `buyLivestock` canonicalises species, validates integer head, enforces 1..60 cap and funding before any state/ledger write | source-verified | `registry-livestock-sales.ts#buyLivestock`; `HERD_CAPACITY_CAPS.feedlot = 60` | Pass |
| Executed | Purchase debits cash and creates a real herd with stable `H-…` id, `avgWeightKg = 380`, `daysSinceBirth = 180`, 3-day starter reserve | source-verified | `buyLivestock` (starter reserve lines ~2120-2160; weight/age ~2094-2115; ledger) | Pass |
| Executed | `createLivestockSystem` is only the tick system (named `livestock` in `CANONICAL_SYSTEM_ORDER`), not an acquisition path | source-verified | `engine/livestock.ts#createLivestockSystem`; `engine/systems.ts:262`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | Pass |
| Effective | Over-capacity (>60) returns `HOUSING_CAP_EXCEEDED` without mutation | source-verified | `buyLivestock` cap branch | Pass |
| Effective | Unfunded returns `INSUFFICIENT_FUNDS` before mutation | source-verified | `buyLivestock` funding branch | Pass |
| Observable | Ignored caller keys (`ageDays`, `daysSinceBirth`, `adult`, `bred`, `veterinaryCleared`, …) are echoed | source-verified | `buyLivestock` `ignoredPurchaseArgs` | Pass |
| Settled | While transitioning to an existing herd, `avgWeightKg` is not overwritten; ledger receipts settle cash | source-verified | `buyLivestock` restock branch | Pass |

## Trace

1. `TOOL_REGISTRY` → `livestockToolEntries` → `buy_livestock` (domain `livestock`,
   action `buy`, phase `M/A/E`, no `available` predicate, so it is visible at
   opening).
2. `invokeTool` → `availableToolsForState` (allowed) → `validateToolArgs` →
   `buyLivestock(state, args, context)`.
3. Species: `canonicalSpeciesId(requestedSpecies)` =
   `normalizeLivestockSpeciesId` over `SPECIES_ID_ALIASES`
   (`engine/calibrated-livestock.ts`). The map contains `feeder`,
   `feeder_cattle`, `feedlot_cattle` → `feedlot` but **not** `beef_feedlot`.
4. Catalog lookup `context.catalog.animals.animals.find(id === speciesId)`;
   rejection `UNKNOWN_SPECIES` with unchanged state.
5. Cap: `HERD_CAPACITY_CAPS[speciesId]` (60 for feedlot) checked against current
   herd head; rejection `HOUSING_CAP_EXCEEDED` before any write.
6. Funding: `pricePerHead * head + 3 * dailyFeed * head * 30¢`; rejection
   `INSUFFICIENT_FUNDS`.
7. Mutation: appends `HerdState` with `speciesId`, `head`, `avgWeightKg=380`,
   `daysSinceBirth=180`, `feedLot` absent until first feed, `manureKg=0`, and a
   `purchase` movement; posts cash→livestock and starter-feed ledger lines.
8. Tick: `createLivestockSystem` (installed by `engine/systems.ts`) runs in the
   `livestock` slot of `CANONICAL_SYSTEM_ORDER`.

## Findings

- **FL-01 (High)** — `beef_feedlot` is advertised but unresolved. See
  [findings-and-fixes.md](findings-and-fixes.md#fl-01).

## Verdict

**Partially functional** — catalog identity, access and acquisition are correct,
but the calibrated `beef_feedlot` alias does not resolve from the live buy path.
