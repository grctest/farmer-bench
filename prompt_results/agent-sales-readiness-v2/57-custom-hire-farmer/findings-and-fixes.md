# Findings and fixes - custom hire

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F57-1 - Custom-work costs and wage-only pay are caller-supplied, not state-derived
- `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (`:3014-3030`) reads `fuelCents`, `laborCents`, `wearCents`, `travelCents` from the call (floored at 0), and `:2756-2759` reads `wageCentsPerHour`.
- These feed `ancillary-income.ts#customWorkMarginCents` (`:128-139`) and `#offFarmWageCents` (`:93-100`), whose result is posted to `cash` (`finance.ts:3066-3083`).
- Effect: zero declared costs pay the full capped income even though the scheduler already charged machine fuel/wear for the bound work order; a huge claimed wage is bounded only by the phase cap.
- Fix: derive costs from the bound work order's persisted machine hours/fuel/wear and the operator's wage record; reject a zero-cost claim when machine work was performed.
- Caller chain: `financeToolEntries` -> `record_ancillary_income` -> `customWorkMarginCents`.

## Low

### F57-2 - Dominance guard is notice-only while caps remain
- `ancillary-income.ts#ancillaryDominanceGuard` (`:183-193`) returns a boolean; `finance.ts:3005-3006` blocks only when a cap is exhausted, otherwise it posts and appends a notice (`:3154-3170`). `lat.md/enterprise-economics.md` says it "stops ancillary income from dominating the score".
- Fix: block further postings when tripped, or correct the doc to "advisory; phase/season caps enforce".

## Passing checks (no finding)

- Offer rate/units are authoritative; caller `rateCents`/`units` ignored (`finance.ts:2767-2858`).
- Licence gate (`LICENCE_REQUIRED`) and work-evidence gate (`NO_WORK_EVIDENCE`) fire before settlement (`:2830-2884`).
- Caps are applied cumulatively at settlement (`:3001-3013`).
- Late liability reduces cash and posts to `losses` (`:3031-3034`, `:3129-3137`).
- Standing hit is a persisted reputation change on the named client (`:3191-3200`).
- Owner-hour conflict refuses over-capacity (`:2888-2899`).
