# Stage 2 - Care actions

Question: can the agent take care actions that actually move the welfare score upward?

## Evidence chain

- Welfare inputs: `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`livestock-welfare.ts:96-227`) sums space (25), housing (20), health (20), bedding (10), SCC (10), care (10), facilities (folded into care) and procedure points (-3..+3).
- Care ledger: `src/farmbench/engine/care.ts#recordCareTask` (`care.ts:517`) writes dated task records; `careStatus` (`care.ts:402`) derives last-feed/water/bedding ages and `healthPenaltyPerDay`, which `herdWelfare` reads for bedding (`livestock-welfare.ts:150-157`) and care (`:169-196`).
- Task table: `CARE_TASK_SPECS` (`care.ts:58+`) prices hours/cost/health delta for feed, water, bedding, clean, vaccinate, vet, milking and others.
- Exposed action: `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:344`), which validates the task, charges crew hours at the bound hand's wage (owner hours unpriced), rejects a duplicate task in the same tick (`animal-care.ts:508-530`), posts cost, calls `recordCareTask` (`:583`) and credits feed/water reserves. Feed and water also flow through the livestock feed/water tools (`registry-livestock.ts:1032`, `:2509`).
- Husbandry procedures feed `husbandryProcedureScore` (`routine-husbandry.ts`) into the welfare report (`livestock-welfare.ts:198-207`).

## What works

Care actions are real, priced state mutations that move the welfare score's bedding, care, health and procedure components. The agent can raise welfare by bedding, cleaning, feeding, watering, vaccinating and vet visits.

## What is broken or missing

- **Some components are effectively fixed in-season.** Space (housing cap) and housing kind require building/assigning structures, not a care task; an agent that starts in confinement cannot reach the housing 20/25 points with husbandry alone. That is a design limit, but the welfare report's `issues` does not say which component is unfixable this season.
- Facility defaults are scored even with no managed housing (`livestock-welfare.ts:124-141`), so `facilityScore` and the care erosion from it cannot be improved by care tasks; only a housing change moves them.
- The crew-hour gate (`animal-care.ts:470-500`) can refuse care early in the season when no hands are hired; the enabling tool is `assign_task`, but the owner-hours path is not offered in the refusal data.

## Agent impact

The agent can clear 65 with care on a reasonably housed herd, but may not know which missing points are reachable.

## Fix

- Return per-component `maxPoints` and `reachableThisSeason` in `WelfareReport`, derived from whether the component depends on care or on a structure.
- In the crew-hour refusal, include `enablingTool: 'hire_worker'` alongside `assign_task`.
