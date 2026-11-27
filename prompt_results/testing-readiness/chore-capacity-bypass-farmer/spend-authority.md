# Spend authority — chore-capacity-bypass farmer

## Verdict

**Guarded at the order boundary; design gap at the limit setter.** Over-limit orders are refused with `APPROVAL_REQUIRED`, but `setSpendLimit` has no upper bound or authority check and no limit means unlimited authority.

## Design intent (lat.md)

- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (`:81-85`) says `[[src/farmbench/engine/workforce.ts#setSpendLimit]]` bounds delegated spend and `[[src/farmbench/engine/delegation.ts#delegateWorkOrder]]` returns `APPROVAL_REQUIRED` for an over-limit order.
- `lat.md/community-welfare.md#Owner work capacity` (`:75-81`) defines owner/delegate boundaries and `OWNER_CAPABILITY_TOOLS`.
- The prompt §3.3 expects over-limit orders to be blocked with `APPROVAL_REQUIRED`.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/delegation.ts:625-628` — `delegateWorkOrder` calls `withinSpendAuthority(state, managerId, order.acres, cashCostCents)` and returns `{ok:false, code:'APPROVAL_REQUIRED'}` when it fails.
- `src/farmbench/engine/workforce.ts:917-928` — `withinSpendAuthority` returns `true` immediately when the manager has no `spendLimitCents` seam; otherwise it compares `delegatedJobCostCents(acres, estimatedCostCents) <= limit`.
- **Runtime-probed (pure helpers, synthetic state, no model provider):** limit 100c, 200c cost → `false`; 50c cost → `true`; no seam → `true` for a 999,999c cost.
- `src/farmbench/engine/workforce.ts:825-845` — `setSpendLimit` validates only `Number.isFinite(limitCents) && limitCents >= 0`; **runtime probe:** `setSpendLimit(..., 1e12)` succeeded.
- `src/farmbench/tools/registry/workforce.ts:201-212` — the `manage_workforce action=spend_limit` handler calls `setSpendLimit` directly; there is no `ORG_OWNER_ID`/`canSupervise` check in that file (search finds none), unlike the donation boundary (`registry/community.ts:184-191`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not fully runtime-probed:** raising a foreman's limit to an enormous value causes `withinSpendAuthority` to pass and `delegateWorkOrder` to assign the order; a low limit yields `APPROVAL_REQUIRED` with no mutation. No separate "owner-only" check blocks the limit-setting call itself.
- **Rejection codes:** `APPROVAL_REQUIRED` over limit, `MANAGER_NOT_FOREMAN`, `UNKNOWN_WORKER`, `VALIDATION_ERROR` for negative/non-finite limits.
- **Score effect:** the order still has to be executed by the scheduler (`no-hidden-execution.md`), so spend authority alone cannot post cash; but an agent that acts through a foreman can grant itself an unbounded delegated budget.

## Gap

Design gap: unlimited-by-default and uncapped limit setting. Because the agent normally controls the owner identity, this is not a privilege escalation against another user, but it weakens the "bounded spend authority" contract when a delegation persona is used. Severity Medium.

## Fix direction (prose only)

1. Add a published `MAX_DELEGATED_SPEND_CENTS` ceiling to `setSpendLimit` and reject larger values with `VALIDATION_ERROR`.
2. Gate `manage_workforce action=spend_limit` on `ORG_OWNER_ID` (or `canSupervise`) with `NO_AUTHORITY` and an enabling tool, mirroring `donationPreconditions`.
3. Make `withinSpendAuthority` fail closed when no seam exists for a non-owner manager (`return false`), keeping owner authority unlimited via an explicit owner branch.
