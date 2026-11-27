# Stage 02 — Opening and eligibility

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Opening tool checks eligibility | `tools/registry/finance-credit.ts#pledge_collateral` at `663-706` | `collateralId` required; `resolveCollateralValueCents` must resolve to a real machine/structure/lot or `UNKNOWN_COLLATERAL` | S |
| Capacity / borrowing base | `finance-credit.ts:708-715` | `funds` derived from state; headroom = `min(pledgedCollateralHeadroomCents, pledgedCollateralValueCents)` | S |
| One-time record / dates | `finance-credit.ts:716-745` | `recordCollateralPledge` marker + `COLLATERAL_PLEDGED` notice; `alreadyPledged` reported, no second value claim | S |
| Rejected opening posts nothing | `finance-credit.ts:673-705` | Original state on missing/unknown collateral | S |

## Complete trace

- **Tool / action**: `pledge_collateral` (order 21.8, `finance`, `M/A/E`); aliases `record_collateral_pledge` (order near 21.8) forward via `creditAliasInvoke` (`finance-credit.ts:83-93,1168-1176`).
- **Handler**: `finance-credit.ts:669-747`; `loanId`/`loan_id` accepted at `680-681` (but absent from exported schema — LIEN-01); caller `collateralValueCents` echoed as ignored (`682-689`).
- **Engine mutation**: `programsState.applications` and `programsState.funds` updated; notice appended.
- **Scheduler / Night caller**: Night pending-pledge settlement (CA `lender.ts#lienSaleGuard` doc at `657-659`).
- **Persisted state / invariants**: marker prefixes `COLLATERAL_PLEDGE_PREFIX`, `LIEN_RELEASE_PREFIX`, `LIEN_PAYOFF_PREFIX` in `engine/lender.ts`.
- **Observation / alert**: `get_lender_status` publishes `pledgedCollateral` with `valueCents` and `lienRelease` (`finance.ts:1182-1188`).
- **Ledger / NAV**: no cash at pledge; `borrowingBaseCents`/`eligibleCollateralCents` bound draws (CA `finance.md#Lender covenants`).
- **Evidence class**: S/CA; no runtime probe.
