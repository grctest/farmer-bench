# Stage 2 — Acquisition (chicken)

**Gate verdict: Partial.** Purchase, caps, minimums, cash, and starter reserves are source-enforced; bought broilers arrive market-ready, which distorts broiler economics (CHK-V6-06).

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Public tool/schema | `buy_livestock` order 81.1, phase `M/A/E` (`src/farmbench/tools/livestock/livestock.ts:97-108`), no hand-written schema → generated fallback (`registry.ts#fallbackInputSchema`, `input-schema-fallbacks.ts#fallbackArgKeysFor`); handler reads `speciesId/species`, `head/headCount`, `housing`, `housingId`, `facilityId` (`registry-livestock-sales.ts#buyLivestock:1704`) | source-verified |
| Species / aliases | `canonicalSpeciesId` → `normalizeLivestockSpeciesId` (`calibrated-livestock.ts:131`; aliases `hen/layers→layer`, `chicken/meat_chicken→broiler`) | source-verified |
| Caps / minimums | `HERD_CAPACITY_CAPS` layer 1500 / broiler 2500 (`registry-livestock-sales.ts:1526`); `HERD_MIN_CAPACITY_CAPS` broiler 300 (`:1543-1548`); over-cap → `HOUSING_CAP_EXCEEDED` before any mutation (`:1776-1788`); structure headroom via `checkHousingCapacity` (`src/farmbench/engine/housing.ts`) layered after the species cap (`:1790-1808`) | source-verified |
| Cash / starter reserves | Catalog price/head (`animals.json`: layer 350¢, broiler 400¢); 3-day starter feed+water charged at nominal feed value and booked to inventory (`buyLivestock:1879-1917,2004-2021`); insufficient cash → `INSUFFICIENT_FUNDS` with itemised `requiredCents/animalCostCents/starterFeedCostCents` | source-verified |
| Herd id / merge semantics | **Second purchase of same species merges into the first herd** (`existingIndex` path `:2025-2066`); new herd id via `createId('herd', …)` (`:2068`). A "second flock" is therefore not a separate herd — batches/ages are herd-level | source-verified |
| Purchase age (caller-proof) | Caller `ageDays/daysSinceBirth/adult/bred` echoed in `ignoredArgs` (`:1816-1823`); age = catalog `purchase_age_days` else `SPECIES_GROWTH_CURVES[species].daysToMarket` (`:1852-1863`) → **layer 126 d, broiler 63 d** (`livestock-growth.ts:51-62,123-134`). Bought broilers are already at market age/weight on day 0 (CHK-V6-06) | source-verified |
| Feed/bedding ordering | `order_input` (catalog-priced, next-morning delivery — see crops audit stage 2 for the shared input-market trace via `deliverDueInputOrders` in `market-system.ts:853`) | source-verified |
| Ledger/NAV | Balanced posting debit `livestock` (+ debit `inventory` starter feed) / credit `cash` (`:2004-2021`); `finance.cashCents` re-derived from ledger (`accountBalanceCents`) | source-verified |

**Repeatability note:** because same-species purchases merge, a second broiler cycle after selling out starts from the surviving merged herd (possibly head 0 with stamps migrated, `:2139-2157`) rather than a clean flock — workable, but the agent must read `get_herd_status`, not assume a fresh herd id.
