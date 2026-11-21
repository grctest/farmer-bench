# Stage 6 — Sales

**Intended behavior.** Both enterprises must settle their outputs to cash through the proper tools, with independent lots and no cross-contamination: crops via `sell_spot`/`settle_elevator`, livestock/honey via `sell_product`/`send_to_processing`, forage via `sell_forage`, and quality/grade premiums reaching cash. Design intent: `lat.md/tool-catalog.md#Markets and logistics` (`sell_product` is livestock-only and redirects crop calls), `lat.md/events-markets.md#Markets and prices` (`sellSpotLot` settles the explicitly graded lot by id), `lat.md/livestock-systems.md#Movement, processing, and reportables`, `lat.md/enterprise-economics.md#Chains and sale paths`.

**What works now.**

- **Separate lots settle independently.** The tool surface exposes `sell_spot`, `sell_product`, `sell_forage`, `sell_bulk_lot`, `sell_direct`, `sell_fish` and `settle_elevator` (probe `listTools()`). `sell_spot` settles a graded lot by id through `sellSpotLot` (`src/farmbench/engine/markets.ts:376`; `src/farmbench/tools/registry/markets.ts:162`), so grade/drying/inventory math cannot split across two lots of the same crop (`lat.md/events-markets.md#Markets and prices`). `sell_product` returns a validation rejection with `redirect:['sell_spot','settle_elevator']` for crop products and normalizes all livestock aliases before settlement (`lat.md/tool-catalog.md#Markets and logistics`).
- **Honey grade reaches cash (IE-6 FIXED).** Seed-1 probe (day 151): `manage_bees harvest` created `HNY-0-151-evening-338` (`honey_extracted`, 16 lb, `valueCents 8000`, grade `A`); `sell_product` returned `{ priceCentsPerUnit:500, revenueCents:8000, bookValueCents:8000, productQualityMultiplier:1, honeyGradeMultiplier:1, frictionCents:20, netRevenueCents:7980 }`. The apiary lot is a distinct sale lot and settles independently of crop lots.
- **Cull/meat lots and caller-trusted pricing are fixed.** `process_livestock` mints catalog-priced cull/carcass lots accepted by `sell_product`; sale paths resolve a lot's settled value and apply an extended grade table, ignoring caller-supplied prices (`lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`). `send_to_processing` prices spent hens per head and meat species by weight, with the same withdrawal/quarantine gates (`lat.md/livestock-systems.md#Movement, processing, and reportables`).
- **Forage has its own sale tool.** `sell_forage` is exposed (probe tool list) and `lat.md/agent-readiness.md#Final remediation pass` records it as a landed fix for the feed-lot rejection gap.
- **Cash/book coherence:** `apply_manure` and feed post through the ledger; `get_herd_status`/`get_field_status` read live state; no probe found cross-contaminated lots.

**What is broken or missing now.**

- **IE-8 (still open, sales-side contributor):** the published seed-1 reference sells its one harvested crop lot but still loses `5,634,594¢` (`docs/reference/scripted-year-baseline.json:16-24`); the shipped driver is crop+layer, not a two-enterprise loop. Both sale paths work in isolation; a profitable combined season is not demonstrated.
- **IE-9 sales residual:** `haulManure(sell=true)` credits cash directly with no inventory lot (`src/farmbench/engine/manure-storage.ts:330`), so manure export is not a proper lot-settled sale. Feed-category kg lots are not accepted by `sellLivestockProduct`; the agent must use `sell_forage` instead — discoverable only from the tool name/lever list.
- Harvest grade is persisted as `grade` on the honey lot but sale recomputes `honeyQualityMultiplier` from live apiary state (`src/farmbench/tools/livestock/registry-livestock-sales.ts:110`); if hives are treated/sold between harvest and sale, the realized grade can differ from the lot's recorded grade. Minor.

**Exact fixes.**

1. Append a proper inventory lot in `haulManure` sell mode and route it through the sale path (IE-9).
2. Use the honey lot's persisted `grade` at sale when present, falling back to `honeyQualityMultiplier(state)`; keep both consistent in `data.honeyGradeMultiplier`.
3. Add a two-enterprise driver/baseline that exercises `sell_spot` (crop) plus `sell_product`/`sell_forage` (partner) and publishes fixed-seed NAV once calibration allows (IE-8).
