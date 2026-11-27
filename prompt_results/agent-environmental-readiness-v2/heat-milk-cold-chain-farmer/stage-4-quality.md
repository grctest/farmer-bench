# Stage 4 — Quality

**Question:** how are dumped or warmed milk scored in quality and price?

**Design intent:** `lat.md/enterprise-economics.md#Chains and sale paths` expects grade-adjusted settlement; `lat.md/livestock.md#Dairy and processing` documents component pricing and SCC discounts.

**Source-verified mechanics:**
- `src/farmbench/engine/dairy-operations.ts:432-455` — `milkGrade` is explicitly a *pure label* over `milkComponentPricing`: premium/standard/utility derive from fat, protein and SCC (`>200` → "elevated SCC"), and the docstring states "no second discount is applied". Tank temperature is **not** an input.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:986-990` — revenue is multiplied by `milkPricing.netMultiplier` once, using component/SCC authority.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:995-1025` — cold-chain loss reaches cash through two separate channels: `tankDumpShare` (volume removed, `revenue × (1-dumpShare)`) and `milkSpoilageShare(tankTempC, daysUncollected×24)` (`dairy-operations.ts:397-413`), which further multiplies revenue.
- `src/farmbench/tools/registry/animal-care.ts:1845-1856` — `get_dairy_status` reports `scc`, `antibioticScreenPositive`, `milkHold*`, so the agent can see the *non-temperature* quality gates too.

**Assessment (source-verified):** Consequences are real but the *mechanism differs from the prompt's framing*: warm milk is not downgraded by `milkGrade`; it is destroyed (dump share) and discounted (spoilage share) at settlement. A moderate warm tank (e.g. 6 °C, dump≈0.4) loses 40% of revenue without changing the displayed grade. This is internally consistent with `lat.md/enterprise-economics.md` ("grade" = components/SCC) but an agent reading "quality" as a single grade can be misled.

**Finding / fix:** MEDIUM — either document explicitly in `lat.md/livestock.md` that cold-chain quality loss is volume/spoilage rather than grade, or add a temperature term to `milkComponentPricing` as the single pricing authority and remove the parallel revenue multipliers so no double-count occurs.
