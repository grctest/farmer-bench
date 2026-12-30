# Stage 13 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support); economic result not re-probed.**

Evidence class: `source-verified` only. No fixed-seed dispatcher probe was authorised, so no runtime success or fixed-seed profitability claim is made.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Ledger | Establish posts apiary debit/cash credit (25000); feed posts inventory/apiary; treat posts chemical/inventory; requeen posts veterinary/inventory; split posts veterinary/inventory; harvest posts inventory/livestock_sales + labour/cash; winter feed posts feed/apiary; winter loss posts losses/apiary; pollination posts once-keyed income or internal no-cash | handlers, `createApiarySystem` | source-verified |
| NAV | `scoreFarmRun` sums `state.apiary[].valueCents` into NAV; honey grade book adjustment applies `HONEY_GRADE_FACTORS` to `HONEY_GRADE_BOOK_CENTS` | `engine/scoring.ts` | source-verified |
| Invariants | `assertStateInvariants` includes unique colony ids, non-negative apiary value/population, apiary contract validation, high-water consistency | `invariants.ts`, `invariants-livestock.ts` | source-verified |
| Repeatability (source) | `winterLossAppliedYearIndex` re-arms each year; `apiaryColonyHighWater` monotonic; `FORAGE_CUT_NECTAR_WINDOW_DAYS` = 45; queen failure rolls each year at 30/120/240; treatment windows persisted | `engine/bees.ts`, `apiary-gates.ts` | source-verified |
| Guard: buy bees | `buyLivestock` returns `USE_APIARY_TOOL`; schema validation rejects first in dispatcher | `registry-livestock-sales.ts`, `livestock.ts` | source-verified |
| Guard: 31st colony | `manageBeesCore` `state.apiary.length >= max_colonies` → `CAPACITY_EXCEEDED`; split also checks | `registry-livestock-bees.ts`, `manageBeesSplit` | source-verified |
| Guard: treatment in withdrawal | `manageBeesTreat` rejects active treatment or unexpired withdrawal | `manageBeesTreat` | source-verified |
| Guard: smoke-tainted honey | taint ≥25% grades `processing` (0.4); taint from ≥55 smoke index accrues | `apiary-quality.ts#honeyGrade` | source-verified |
| Guard: sprayed bloom | `beekeeperFallout` 25% fee dock + 12 standing; drift health loss; harvest bee-hazard factor | `apiary-quality.ts`, `crop-completion-harvest.ts` | source-verified |
| Guard: starved strip | cut inside 45 days → nectar floor 0.3 → dearth ticks → health/population loss → winter deficit | `apiary-quality.ts`, `bees-winter-storage.ts` | source-verified |
| Guard: dead-colony contract | accepted contract requires live colony; winter loss cancels and refunds; dead colony delivers 0 → booking fee only | `bees.ts`, `invariants-livestock.ts` | source-verified |

## Source-derived economic sketch (not a probe)

Per colony, per 365-day year (all from catalog/calibrated constants):

- **Revenue** — honey: nectar 0.08 kg/day × 181 days × ~2 (pop share) × ~0.8 health × ~0.8 weather × bloom ⇒ ~15–20 kg (~33–44 lb) at 500¢/lb × grade factor (1.0 A / 0.9 B / 0.72 C / 0.4 processing) ⇒ ~14,000–22,000¢. Pollination: internal service = no cash; rent-out contract at 7750¢ baseline (±10% seeded, risk/forage/dock factors) ⇒ up to ~6,500–9,000¢ per contracted hive.
- **Operating cost** — winter syrup to the effective ration 27.2 kg × 120¢/kg ⇒ ~3,264¢; varroa treatment 800¢; requeen 4,500¢ if queen fails (0.175/yr); split 6,000¢ if taken; chore overtime only past 8/phase.
- **Capital** — hive 25,000¢ establish, booked `valueCents` 20,000 at 80% health.

So a well-managed colony can cover operating cost from honey alone in year 1 and is strongly positive if it also earns pollination fees, but the 25,000¢ hive capital needs 1.5–2 seasons of surplus to pay back. This is a source-derived feasibility estimate only and does not establish profitability for any fixed seed. **Economic result: not re-probed.**

## Findings

- **F-01 (High):** capacity binding gap (see stage 7) still open.
- **F-03/F-04 (Medium):** published catalog ration and mite-growth numbers understate the effective values, complicating agent budgeting.
- All named guard paths fail safely and non-destructively in source.
