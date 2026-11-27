# Stage 2 — Opening and eligibility (collateral and lien)

Verdict: **pass** — `pledge_collateral` resolves a real asset, ignores caller value, records a unique pledge and never posts cash. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `pledge_collateral` single entry, M/A/E | source-verified | `finance-credit.ts:640` | pass |
| Collateral must resolve to machine/structure/lot | source-verified | `lender.ts#resolveCollateralValueCents:559`; `finance-credit.ts:667-682` | pass |
| Caller `collateralValueCents` ignored | source-verified | `finance-credit.ts:659-666` (`ignoredArgs`) | pass |
| Pledge marker + notice written once | source-verified | `finance-credit.ts:693-711`; `lender.ts#recordCollateralPledge:490` | pass |
| `loanId` echoed but absent from exported schema | source-verified | 0 hits in `input-schema-fallbacks.ts` | **fail (F-01)** |

## Full trace

- **Public tool/action + schema:** `pledge_collateral` / `pledge`; generated schema has `collateralId`/`collateral_id` but not `loanId`.
- **Registration/availability:** one entry, order 21.8; no availability predicate.
- **Handler:** `finance-credit.ts#pledgeCollateralTool:646-724` — `resolveCollateralValueCents`, `deriveCollateralFunds`, `pledgedCollateralHeadroomCents`.
- **Engine mutation:** `programsState.applications` pledge marker, `funds[collateralValueKey]`, notice.
- **Scheduler/Night:** `settleDueCreditDisbursements` honors pending pledges (`finance.ts:661`).
- **Persisted state/invariants:** pledge marker prefixes validated on reads.
- **Observation/alert:** `COLLATERAL_PLEDGED` notice; `UNKNOWN_COLLATERAL` specific rejection.
- **Ledger/NAV:** no cash movement at pledge; borrowing base changes.
- **Fix refs:** F-01.
