# Stage 06 — Reputation and standing

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `COUNTERPARTY` | `engine/reputation.ts#18-42` | Closed counterparty keys including `landlord`, `contractor`, `regulator`, `coop` | S |
| Multipliers applied from persisted score | `reputation.ts#reputationPriceMultiplier:106`, `#reputationTermsMultiplier:112`, `#reputationServiceFeeMultiplier:124`; `options.ts#standingPriceFactor`; `market-system.ts#futuresMaintenanceFloorCents:968` | Terms widen/tighten from score; neutral 50 = 1.0 | S |
| Default remembered | `reputation.ts#recordDefaultReputation:255-267`; `credit.ts#applyRatingEvent` | -25/-30 hit plus `defaults++`; lender rating events persisted | S |

## Complete trace

- **Tool / handler**: `request_credit`, `refinance_loan`, `pledge_collateral`, `release_lien` (`finance-credit.ts`); `get_reputation`; `get_lender_status`.
- **Engine mutation**: `adjustReputation`, `applyRatingEvent` on adverse credit outcomes (CA `finance.md#Credit and debt`).
- **Night caller**: `lending-night.ts#covenantsNight` promotes default on uncured breach; `credit.ts#applyOverdraftDistress`.
- **Persisted state / invariants**: `state.reputation`, `programsState.applications` rating events.
- **Observation / alert**: `get_lender_status` exposes `rating`, `standingBand`, `defaultedLoanId` (`finance.ts:1154-1174`).
- **Ledger / NAV**: standing changes rates/access only, not a NAV bucket (`reputation.ts:6-7`).
- **Evidence class**: S/CA; no runtime probe.
