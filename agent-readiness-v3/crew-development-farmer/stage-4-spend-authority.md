# Stage 4 — Spend authority

The agent sets per-worker spending limits and expects an over-limit delegated order to be refused with `APPROVAL_REQUIRED`.

## Intended behavior

`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` states that `setSpendLimit` bounds delegated spend and `delegateWorkOrder` returns `APPROVAL_REQUIRED` for an over-limit order. `lat.md/scheduler#Supervisor hierarchy` notes work orders can be handed to a qualified hand, with the scheduler still owning progress and settlement.

## What works now

- `setSpendLimit` (`src/farmbench/engine/workforce.ts:342-362`) validates worker and non-negative limit, then writes `spendLimitCents` onto the worker seam. `manage_workforce action=spend_limit` (`src/farmbench/tools/registry/workforce.ts:115-126`) exposes it. Probe: `limitCents: 50000` stored on W-1's seam.
- `withinSpendAuthority` (`workforce.ts:365-375`) compares `acres * DELEGATED_SPEND_CENTS_PER_ACRE (1800)` to the seam limit; an unset limit means no restriction (returns `true`).
- `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:435-495`) calls it at `:462` and returns `{ ok: false, code: 'APPROVAL_REQUIRED' }` at `:463`. Engine-level probe: a 40-acre job costs a provisional 72,000 c; with a foreman limit of 1,000 c the call returned `APPROVAL_REQUIRED`, with 200,000 c it returned OK. This is a genuine, real-state gate — not a notice.
- The limit also surfaces in observation readiness (`observe.ts:780-782`), so the agent can verify it.

## What is broken or missing now

- **Authority is checked against the manager, not the delegated worker (CD-4-adjacent, by design).** `delegateWorkOrder` passes `managerId` (the delegating foreman) to `withinSpendAuthority` (`delegation.ts:462`), while `setSpendLimit` is described as a *per-worker* limit. For the owner (`ORG_OWNER_ID`) there is no seam, so owner delegations are unbounded. The mechanics are internally consistent (a foreman is the spender), but the tool description at `workforce.ts:39` says "set a foreman spending limit" while the prompt's mental model is "per-worker spend limits"; a persona that sets a limit on the *working* hand gets no gate.
- `DELEGATED_SPEND_CENTS_PER_ACRE = 1800` (`workforce.ts:51`) is explicitly provisional and has no live calibration or observation. An agent cannot tell what a "reasonable" limit is without reverse-engineering the constant; the rejection data at `delegation.ts:463` carries only the code, not the required cents.
- No tool reads the spend limit back except observation; `manage_workforce` has no `get_spend_limits` action.

## Exact fixes

1. Clarify the ownership: either change `delegateWorkOrder` to check the delegated worker's limit as well (e.g. require both manager and worker limits), or rename the tool description/data to "manager spending authority" so the persona does not set limits on the wrong hand. Add a test that delegating under a worker-only limit is actually gated.
2. Include `requiredCents`, `limitCents` and `delegatedWorkerId` in the `APPROVAL_REQUIRED` result (`delegation.ts:462-463`) so the agent can compute the correct limit in one step.
3. Add a `manage_workforce action=spend_limits` read that lists each worker's limit (and `withinSpendAuthority` result for the next due order), and publish the 1,800 c/acre basis in observation or `get_profit_levers`.
