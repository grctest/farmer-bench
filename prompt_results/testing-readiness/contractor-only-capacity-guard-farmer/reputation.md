# Reputation

Checks whether contractor standing changes capacity and whether read tools explain the change.

## Documented intent
- `lat.md/community-welfare.md` (counterparty reputation / neighbour standing): reputation scales available contractor capacity and is readable via `get_reputation`.

## Current source
- `reputationAdjustedContractorCapacityPct` scales the remaining pool by `getCounterpartyReputation(state,'contractor').score`. `[source-verified]` (`contractor-capacity.ts:483`; `machinery.ts:529–533`).
- `hire_contractor` writes +2 on fulfilment via `adjustReputation`; `settleBookingForfeiture` writes −3 on cancellation. `[source-verified]` (`machinery.ts:3043,3129`; `engine/reputation.ts#adjustReputation`).
- `get_reputation` (community registry) and `get_contractor_market` expose the current score. `[source-verified]` (`tools/registry/community.ts:289`; `machinery.ts:2007`).

## Gap
- **CG-5 (still open, Low):** neither read view explains *why* the score moved (honoured/cancelled job history), so the capacity delta is opaque to the agent. `[source-verified]`.

## Resolved
- Earlier "no public path writes contractor reputation": **fixed** — both hire-fulfilment and forfeiture write it. `[source-verified]`.

## Verdict
Capacity adjustment and writes: **pass**. Explanation: **minor gap**.
