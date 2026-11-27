# Stage 8 — Products and quality grading

**Stage verdict: Partially functional.** Egg lots are minted from integer egg units and settled at the catalog 320¢/dozen with state-derived shell-quality and welfare multipliers; spent-hen lots are catalog-priced; manure is a separate herd quantity. But the range 1.12 premium never reaches this path (LH-01), egg lots carry no persisted grade (LH-09-adjacent), spent-hen lots get a hardcoded `grade: 'A'` rather than a state-derived grade (LH-09), and registering the layer program can lower the egg multiplier from 1.0 to 0.96 (LH-16). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Catalog eggs = 320¢/dozen, spent-hens = 150¢/head, manure = 2¢/kg | source-verified | `catalog/data/products/livestock.json:5-19, 179-193, 195-209` | pass |
| Daily egg count integer-converted; dozens at settlement | source-verified | `registry-livestock.ts:244-271` (floor units), `:753-756` (12 eggs/dozen), `registry-livestock-sales.ts:377-383, 745-751` | pass |
| Range eggs carry 1.12; caged do not | source-verified | `housing.ts:282` only used by `grazing.ts:100, 803, 921`; live sale no premium | **fail (LH-01)** |
| Egg grade persisted on lot | source-verified | `registry-livestock.ts:916-965` (lot has no `grade`/`qualityGrade`); `registry-livestock-sales.ts:405-421` derives from lot grade (absent→1) and shell | **fail (LH-09)** |
| Spent-hen grade persisted from state | source-verified | `animal-care.ts:897-929` sets `grade: 'A'` unconditionally | **fail (LH-09)** |
| Graded dozen price, no caller override | source-verified | `registry-livestock-sales.ts:283-295` rejects price args; `:745-751` uses catalog base × multipliers | pass |
| Withdrawal/heat flock cannot ship premium egg | source-verified | `livestockProductGateBlock` `:214-255` and call at `:442-452`; quarantine/withdrawal block all layer herds for `eggs` | pass |

## Public tool / action and exact schema

- `manage_livestock action:collect` — `herdId`, `product: 'eggs'`, optional `unit` (`tools/livestock/livestock.ts:17`; handler `registry-livestock.ts:665-1002`).
- `sell_product` — domain `markets`, M/A/E, `LIVESTOCK_ONLY_TOOLS` gated on livestock domain (`tools/registry/markets.ts:540-542`, `tools/registry.ts:485-517`). Accepted args include `product`, `qty|quantity`, `inventoryLotId`, `channel`, `schedulePickup`, `pickupDay`; all price-like arg names are in `PRODUCT_PRICE_ARGS` and rejected (`registry-livestock-sales.ts:156-166, 283-295`).
- `send_to_processing` — `tools/registry/markets.ts:930`, slot/head/product args; applies the same sale gate (`:995-1023`).
- `process_livestock` — mints a `spent-hens` lot from live head (`tools/registry/animal-care.ts:775-945`).

## Registration / availability predicate

`manage_livestock` requires a herd; `sell_product` and `send_to_processing` are advertised only when the livestock domain is active (`registry.ts:513-515`); `process_livestock` requires `state.livestock.length > 0` (`animal-care.ts:779`). `sellLivestockProduct` validates the product is a catalogued livestock product and is mapped (`registry-livestock-sales.ts:296-311`); `eggs` and `spent-hens` map to `layer` (`:84-112`).

## Handler

`collectLivestock` verifies the product is in `animal.products` and in `DAILY_COLLECT_PRODUCTS.layer = ['eggs']` (`registry-livestock.ts:221-225, 687-722`), draws floored egg units, creates an `egg` lot worth `base_price × stockUnits / 12`, posts inventory debit / `livestock_sales` credit, and decrements the herd pool (`:916-965`). `sellLivestockProduct` filters `egg` lots, computes quality multipliers, enforces the sale gate, residue test, amount and ledger, and removes the sold quantity (`:381-452, 745-839, 911-964`).

## Engine mutation

Egg units on the herd decrease; inventory egg lots are created and later reduced; ledger `inventory`/`livestock_sales`/`cash|receivables` postings; `finance.cashCents` rebuilt from ledger. `eggShellQualityMultiplier(state)` reads the active laying batch's `shellQualityPct` (default 96) weighted by bird count and bounds to [0.5, 1] (`registry-livestock-sales.ts:194-211`). `lotQualityMultiplier` uses each lot's `grade`/`qualityGrade` via `gradeMultiplier` (`engine/market-sale-paths.ts:208-212`), defaulting to 1 when absent.

## Scheduler / Night caller

Egg units accrue each tick in `advanceHerdForTick` (`livestock-tick.ts:1032-1091`); collection/sale are synchronous dispatcher calls. No scheduler work order binds them.

## Persisted state + invariants

`herd.productUnits`, `inventory[]` lots (`productId`, `quantity`, `unit: 'egg'`, `valueCents`, `origin`), `poultryCycle.batches[].shellQualityPct`, `herd.treatments/disease`. `assertStateInvariants` checks non-negative herd outputs and ledger balance (`invariants-livestock.ts:262-279`, `invariants.ts:89-118`). Lots have no grade invariant for eggs.

## Observation / alert

`projectHerdBlocks` publishes `productUnits` (`observe-views.ts:1583-1585`); `poultryAlerts` warns when shell quality <80 (`poultry.ts:583-590`); `get_observation` exposes inventory lots through observability tools. Sale results report `productQualityMultiplier`, `eggShellQualityMultiplier`, `quantitySold`, `priceCentsPerUnit`, `revenueCents` (`registry-livestock-sales.ts:966-1001`).

## Ledger / NAV settlement

Base revenue = `round((320 × egg_count / 12) × (1 + certification%) × welfareMultiplier × honeyGate × productQualityMultiplier)` (`registry-livestock-sales.ts:745-751`). Collection books inventory at the same 320/12 basis (`registry-livestock.ts:896-929`). NAV includes inventory lots and receivables (`scoring.ts:452-488, 548-579`). No range premium term exists.

## Exact source symbols

`catalog/data/products/livestock.json:5-19`; `registry-livestock.ts#collectLivestock:665`, `#resolveProductUnitDraw:244`, lot creation `:916-965`; `registry-livestock-sales.ts#sellLivestockProduct:258`, `#eggShellQualityMultiplier:194`, dozen conversion `:377-383`, revenue `:745-751`; `housing.ts#eggPremiumMultiplierFor:282`; `grazing.ts#runHousingPairFixture:803`; `animal-care.ts#process_livestock:775`, grade `'A'` at `:927`; `market-sale-paths.ts#gradeMultiplier:208`.

## Gaps

- **LH-01 (High)** — the 1.12 range premium is absent from both lot valuation and sale revenue; range flocks only gain up to 8% via the generic welfare multiplier.
- **LH-09 (Medium)** — egg lots do not persist a grade; spent-hen lots get `grade: 'A'` regardless of condition/health, so a poor-condition bird can clear 1.0× grade at one outlet while `send_to_processing` applies welfare/weight docks at another.
- **LH-16 (Low)** — for a bought flock without `poultryCycle`, `eggShellQualityMultiplier` returns 1; after `manage_poultry action:register` it seeds `shellQualityPct: 96`, returning 0.96, so the "recommended" layer program silently lowers egg price until shell quality is improved.
