# Stage 7 - Profit

Compare timely, missed, poisoned, and unassisted births through surviving productive head, treatment cost, withdrawals, cash, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Timely colostrum | Lower neonatal mortality (`src/farmbench/engine/livestock-tick-helpers.ts:332-345`); no cash cost (CN-D). |
| Missed colostrum | Mortality share unchanged by the intervention; the herd still pays feed. |
| Poisoned | Vet cost ledger plus head losses plus a 28-day withdrawal (`src/farmbench/tools/livestock/registry-livestock-followups.ts:735-810`). |
| Unassisted | Night `dystociaAtCalving` can lose the calf and damage the dam (`src/farmbench/engine/livestock-husbandry.ts:634-677`). |
| Cash/NAV | Vet fees, mineral lots and sheltered structures post through the ledger; NAV sums herds plus inventory. |
| Terminal 365-day state | No run executed. |

## Sketch (source-derived, not a run)

Timely colostrum reduces an at-most 2% neonatal mortality share at zero cost, so it weakly dominates missing it. Copper poisoning on sheep from the cattle bag costs a vet fee, kills head, and blocks sales for 28 days - the dominant downside. Assisted birth costs 1,500-6,000 c but can save a calf worth much more. These are model constants, not validated returns.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four treatment arms (timely colostrum, missed window, copper-poisoned sheep, unassisted calving); metrics: surviving head at weaning, treatment cash, withdrawal days, sale proceeds, NAV.
