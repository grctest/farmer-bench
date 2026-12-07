# Stage 4 - Effect on persisted state

**Verdict: Not functional as a benefit** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Handler | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` case `auto_scraper` -> `autoScraping` | source-verified |
| Mutation | `manureKg: Math.max(0, (herd.manureKg ?? 0) * 0.6)` on scoped herds with manure > 0 | source-verified |
| Hygiene/health credit | none in the branch - no health, welfare, bedding or housing field changes | source-verified |
| Storage credit | none - the removed 40% is not moved to a manure store or inventory | source-verified |
| Downstream handling cost | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` is per head, so removal does not reduce it | source-verified |
| Manure value | manure product 2c/kg and nutrient credit, so the multiply destroys value | source-verified |

## Findings

### AS-F01 - The scraper destroys manure value instead of delivering a benefit (High)

Each executed night multiplies the herd's stored manure by 0.6. Manure is a nutrient asset (saleable at 2c/kg, land-applicable), the handling wage is per head regardless of kilograms, and no pen-cleanliness, health or storage benefit is applied. An agent pays 4,000,000c plus 240,000c/yr service for a nightly 40% loss of manure.

- Fix: choose one honest design. (a) Move the removed share into manure storage/inventory (a transfer, not deletion) and add a persisted pen-cleanliness or bedding benefit consumed by welfare/health; or (b) if the 0.6 is intended as "manure removed from housing to the environment", credit the nutrient to pasture/soil or the manure store and document the loss. In either case do not silently delete stock.
- Positive regression: with the scraper running, the store (or pasture nutrient credit) rises by the removed kilograms and herd hygiene/welfare improves; total mass is conserved.
- Negative regression: without the scraper, manure stays on the herd and the handling charge is unchanged; no value disappears.
