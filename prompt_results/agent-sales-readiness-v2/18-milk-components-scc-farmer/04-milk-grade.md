# 04 — Milk grade (`milkGrade` / `milkSettlementMultiplier`)

**Question:** check `milkGrade` and `milkSettlementMultiplier`; are grades applied at settlement?

## Verdict

**Applied indirectly — grades are derived from the same priced multiplier and the multiplier is settled; the grade label itself is not a separate haircut.**

## Live-caller chain (`source-verified`)

- `src/farmbench/engine/dairy-operations.ts#milkGrade` (line 683) calls `#milkComponentPricing` and returns `{grade, multiplier, reasons}` where the grade is `premium` if `netMultiplier ≥ 0.95` and no reasons, `standard` if `≥ 0.8`, else `utility`.
- Callers: `#milkOutletBlock` (842), `registry-livestock.ts#collectLivestock` (1955 — writes `grade` on the lot), `registry-livestock-sales.ts#sellLivestockProduct` (1337 — fallback derive), `milkGrade` itself is surfaced in the collect and sale readouts.
- Settlement path: the lot's frozen `netPriceMultiplier` (computed at collect through `milkComponentPricing` → `milkSettlementMultiplier`) is multiplied into `baseRevenueCents` at `sellLivestockProduct` (lines ~1369–1385). `milkGrade`'s label is derived `multiplier`, never a second discount — as the source comment says, "no second discount is applied".
- Documented in `lat.md/livestock.md#Dairy and processing` (grading + SCC ladder) and `lat.md/enterprise-economics.md#Chains and sale paths`.

## Probe evidence (`runtime-probed`, seed 1)

- Live collect at fat 3.47 / protein 2.98 / scc 100 → `componentMultiplier 0.943`, `sccDiscount 1.022`, `netPriceMultiplier 0.963`, **`milkGrade: "standard"`**.
- Live sale of that lot → `milkGrade: "standard"`, `milkNetPriceMultiplier: 0.963`, `revenueCents: 9542`.
- Lower components (fat 2.9 / protein 2.8, scc 100) → net 0.865 → would grade `standard` (≥0.8). A `utility` grade requires a net multiplier below 0.8; only a fat/protein drop to the clamp floor (~0.7) or an SCC penalty gets there.
- The grade multiplier is never applied twice: `milkNetMultiplierApplied = min(lot.netMultiplier, ceiling)` is the only settlement multiplier.

## What is broken or missing

1. **Grade label and the crop grade table collide in observation.** A milk lot labelled `standard` reads `gradeDiscountRate: 0.28` from the crop grade table in `buildSalesObservationSlices` (see 01-orientation). The label is not a canonical crop grade; `productGrade` is deliberately `null` for milk in `sellLivestockProduct` (line ~765) but the observation does not do the same.
   *Fix:* make the sales observation skip the canonical grade table for milk lots and quote via the lot's `netPriceMultiplier`.

2. **No independent grade outcome or acceptance.** The prompt asks whether grades change price or acceptance; the answer is: `milkGrade` is a *label* over a priced multiplier (no separate price step, no acceptance gate by grade). That is defensible but should be explicit in the docs: the grade has no authority beyond the multiplier; if a scoring demand expects a grade-driven premium/discount, it does not exist separately.

3. **The grade is frozen at collect.** Later herd SCC/component changes do not reprice a held lot — intentional (FB-10-01) but the sale readout cannot explain the frozen inputs (see 02-component-pricing).

## Fixes

- Exclude milk from the canonical grade-discount table in observation.
- Persist the grade's `multiplier` on the lot and echo it at sale.
- Document explicitly that milk grades are presentational labels over `milkSettlementMultiplier`.

