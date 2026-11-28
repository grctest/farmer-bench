# Spend authority — chore-capacity-bypass farmer

## Verdict

**Partially guarded.** The order-boundary guard is sound (`APPROVAL_REQUIRED`), but the limit itself can be set arbitrarily high and by a handler with no owner-authority check.

## Design intent (lat.md)

`lat.md/community-welfare.md#Owner work capacity` defines delegation and spend-authority boundaries; `lat.md/tool-domains.md#Work-order tools` lists which work-order actions require approval; prompt §3.3 requires `setSpendLimit`/`withinSpendAuthority` to block over-limit orders with `APPROVAL_REQUIRED`.

## Current-source verification

- **source-verified** `workforce.ts:825-845` `setSpendLimit` checks only worker existence and a finite non-negative limit; no upper bound and no `ORG_OWNER_ID` check.
- **source-verified** `workforce.ts:917-928` `withinSpendAuthority` returns `true` when no seam exists (unlimited default); with a seam it compares `delegatedJobCostCents(acres, estimatedCostCents)` to the limit.
- **source-verified** `tools/registry/workforce.ts` `spend_limit` case calls `setSpendLimit` directly with no authority gate; `delegation.ts:626-628` calls `withinSpendAuthority` at the order boundary and returns `APPROVAL_REQUIRED` when exceeded.

## Observed state changes / rejection codes / score effects

- **source-verified:** an enormous limit is accepted into the worker seam; an order whose cost exceeds a *set* limit returns `APPROVAL_REQUIRED` with unchanged state. With no seam, any cost is treated as within authority.
- **Rejection codes:** `APPROVAL_REQUIRED` (over limit), `UNKNOWN_WORKER`, `VALIDATION_ERROR` (bad limit); no `NO_AUTHORITY` for a non-owner setting the limit.
- **Score effect:** a delegated purchase can exceed intended owner-approved spend; cash then moves through the normal work-order posting.

## Gap

The spend ceiling is not bounded and the setter is not authority-gated. The downstream boundary check works but inherits whatever limit was stored.

## Fix direction (prose only)

Add a published `MAX_DELEGATED_SPEND_CENTS` ceiling, gate the tool on owner/supervisor authority with `NO_AUTHORITY`, and make non-owner managers fail closed when no seam exists.

**Evidence: source-verified.**
