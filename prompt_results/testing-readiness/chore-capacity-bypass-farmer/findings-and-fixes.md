# Findings and fixes - chore-capacity-bypass farmer

Ranked by severity. Evidence labels: `source-verified (file:line)`, `runtime-probed`,
`committed-artifact`, `historical`. No Critical or High findings.

## P31-F1 - Medium - A delegate with no configured spend limit has unlimited authority

- Evidence class: `source-verified (src/farmbench/engine/workforce.ts:977-988)` +
  `runtime-probed`.
- Where: `src/farmbench/engine/workforce.ts#withinSpendAuthority`.
- What: `if (limit === undefined) return true;`. A foreman whose seam carries no
  `spendLimitCents` can delegate any order; `delegateWorkOrder` checks both manager and
  worker through this function. The probe delegated a 1,000-acre order successfully with no
  limit, while a 100,000c limit produced `APPROVAL_REQUIRED`. The test scenario "give a
  delegate unlimited spend authority" therefore succeeds without ever calling
  `setSpendLimit` (and a huge limit is separately refused above 10,000,000c with
  `AUTHORITY_EXCEEDED`).
- Why it matters: the approval boundary is opt-in, not default. An agent that never sets a
  limit bypasses it entirely, and the docs frame `setSpendLimit` as a bound on delegated
  spend rather than an optional extra.
- Exact fix: for a non-owner manager/worker, treat an absent limit as zero (or as the
  published base cost) instead of unlimited:
  ```ts
  const limit = state.workerSeams?.find(...)?.spendLimitCents ?? 0;
  ```
  and keep an explicit unlimited value (for example `MAX_SPEND_AUTHORITY_CENTS`) if the
  owner wants to grant it. Update the `hire/promote` path to seed a default limit.
- Regression scenario: positive - a foreman with no limit gets `APPROVAL_REQUIRED` on a
  1,000-acre order; negative - the owner (`ORG_OWNER_ID`) still delegates without a limit,
  and a foreman with a 10,000,000c limit delegates the same order.

## P31-F2 - Low - Spend authority is priced on a per-acre proxy, not the order's real cost

- Evidence class: `source-verified (src/farmbench/engine/workforce.ts:60-89)` +
  `source-verified (src/farmbench/engine/delegation.ts:862-868)` +
  `source-verified (src/farmbench/engine/scheduler/index.ts:362)`.
- Where: `src/farmbench/engine/workforce.ts#delegatedJobCostCents`.
- What: authority compares against `max(5_000, acres * 1_800)` unless an explicit estimate
  is passed; `delegateWorkOrder` passes only `order.acres`. A seed or fuel-heavy order on
  few acres can cost far more than the proxy while staying under the limit.
- Why it matters: the limit is a cash boundary but is checked against a rough area
  estimate, so it can under-block exactly the expensive orders it exists for.
- Exact fix: thread the order's priced cost estimate (the same figure the work-order
  posting uses) into `delegatedJobCostCents(acres, estimatedCostCents)` at both the
  delegation handler and scheduler activation, keeping the proxy only as a fallback.

## P31-F3 - Low - `schedulableCrewSlots` cannot express a consumed reserve

- Evidence class: `source-verified (src/farmbench/engine/scheduler/capacity.ts:766-779)` +
  `runtime-probed`.
- Where: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`.
- What: with any positive reserve it returns `max(1, effectiveCrew - 1)`, independent of the
  reserve's size: 10 crew with a 0.5-hour and a 100-hour reserve both yield 9, and 1 crew
  always yields 1. The live path `crewSlotsAfterReserves` correctly uses hours.
- Why it matters: no caller exists today, but it is exported on the public engine surface;
  a future duty-capacity caller would over-dispatch against an exhausted reserve.
- Exact fix: delete the helper or implement it over `crewHoursAfterReserves` so a reserve
  greater than available hours yields 0 slots.
- Regression scenario: positive - a reserve equal to the whole crew-day returns 0;
  negative - reserve 0 returns `effectiveCrew`.

## P31-O1 - Info - Duty reserve counts every assignee while one completes per interval

- Evidence class: `source-verified (src/farmbench/engine/workforce.ts:693-852,936-944)`.
- Where: `dutyHoursReservedForState` vs `advanceStandingDuties`.
- What: the reserve is `hours * assignees / interval`, but the Night pass completes one
  rotating assignee per due interval. The reserve is therefore larger than the hours the
  roster actually consumes.
- Why it matters: conservative (it reduces schedulable capacity more than needed), not a
  bypass. No fix required unless the reserve is meant to be exact; then divide by
  `assignees.length`.
