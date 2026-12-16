# Stage 3 - Collateral

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `pledge_collateral`, `release_lien`, `request_credit collateralId`, `borrow_operating_line` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - pledge/release markers written |
| Effective | Pass (source) - advance rate applied to state-derived eligible value |
| Observable/recoverable | Pass - `SALE_REQUIRES_LIEN_RELEASE` names payoff/release |
| Settled/durable | Pass (source) - unique markers, idempotent release |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Eligible collateral computed from state | `src/farmbench/engine/lender.ts#eligibleCollateralFromState` | SV |
| Advance rate is published | `#ADVANCE_RATE_PCT`, `#COLLATERAL_ADVANCE_PCT` | SV |
| Pledge recorded with lot binding | `#recordCollateralPledge`; `#recordWarehouseReceipt` | SV |
| Release recorded | `#recordLienRelease` | SV |
| Released assets do not pad headroom | `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` | SV |
| Sale guard shared | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | SV |

## Trace

- Tools: pledge/release/credit draw.
- Availability: eligible asset id.
- Handler mutation: applications markers.
- Night: collateral covenant.
- Persisted state: pledge keys validated.
- Observation: pledged ids and headroom.
- Ledger/NAV: pledged lot keeps NAV; line headroom at 60%.
- Rejection/recovery: sale refused until release.

## Notes

`M-43-1` does not reproduce: livestock and insured-crop collateral are state-derived (animal tag, warehouse receipt, outlet decision).
