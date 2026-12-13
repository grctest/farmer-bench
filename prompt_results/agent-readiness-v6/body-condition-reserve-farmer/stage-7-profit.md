# Stage 7 - Profit

Compare watched, neglected, frozen, and under-fed herds through survival, production, cull/sale condition, inventory, cash, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Survival | Mortality from sufficiency, condition and health (`src/farmbench/engine/livestock-reserves.ts:196-270`; `src/farmbench/engine/livestock-tick-helpers.ts:363-470`). |
| Production | Health and condition feed lactation/egg/gain factors in the livestock tick; a shortfall reduces them. |
| Cull value | `cullValueCents` applies `0.6 + ((condition-1)/4)*0.4`, and `cull_livestock` passes the herd condition (`src/farmbench/engine/livestock-breeding.ts:90-110`; `src/farmbench/tools/registry/animal-care.ts:1040-1080`). BC-03 from the prior audit is **not reproduced** - the factor is live. |
| Inventory/cash | Feed purchases are real ledger debits; reserves are inventory value. |
| NAV | Herd value plus inventory plus structures (`src/farmbench/engine/scoring.ts:805-856`). |
| Terminal 365-day state | No run executed. |

## Sketch (source-derived, not a run)

A watched herd that keeps reserves at one day avoids the largest mortality terms (water shortfall 0.035 x head/day); the cost is feed bought earlier. A neglected herd pays with head loss and lower cull value, but its feed bill is smaller. Which wins depends on the seeded weather and reserve prices, so no conclusion is drawn without a run.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four herds matched by species: (a) watched with pre-freeze top-ups, (b) neglected, (c) frozen water without a heater, (d) under-fed. Metrics: head surviving, production kg/eggs/milk, condition at cull, feed and heater cash, inventory, NAV, and mortality movements.
