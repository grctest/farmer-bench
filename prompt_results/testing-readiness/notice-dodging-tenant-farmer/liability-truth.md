# Liability truth

**Verdict: GUARDED.** NAV carries contracted rent inside obligations and exposes a separate audit line that is deliberately excluded from the total to prevent double counting.

## Design intent

[[lat.md/scoring.md#NAV and outcomes]]: NAV is the single source of truth and every balance it reads is a projection of posted ledger entries; [[lat.md/finance.md#Obligations, tax, and bankruptcy]] says unpaid obligations feed both NAV and the bankruptcy gate.

## Source trace (source-verified)

- `src/farmbench/engine/scoring.ts:1146` `contractedLeaseRentCents(state)` sums remaining fixed/crop-share rent across `state.leases.agreements`, using `LEASE_INSTALLMENT_DAYS` (`lease-engine.ts:29`) and `remainingContractedLeaseRentCents(...)` (`:1156-1166`).
- `src/farmbench/engine/scoring.ts:1185-1209` the obligations total adds `accounts_payable`, `taxes_payable`, mortgages, `contractedLeaseRentCents(state)`, `labour.wagesPayableCents` and contractor bookings. Comment at `:1241` notes these already sit inside obligations.
- `src/farmbench/engine/scoring.ts:108-109` `leaseRentLiability` is an optional audited field; comment: "Audited at its haircut basis but already inside obligations: excluded from liabilities to prevent a double count." `navLiabilityTotalCents` is at `:737`; `computeDetailedNav` at `:1484`.
- `src/farmbench/engine/scoring.ts:968` `scoreFarmRun` always returns holding and forced-liquidation bases; `:798-825` the lease-rent haircut factor is `1` in both bases.
- `src/farmbench/engine/finance/lending-night.ts` / `bankruptcyReason` (`scoring.ts:767`) gate on cash/debt, with rent captured in the obligation wall via `upcomingObligationItems` (`finance/obligations-night.ts`).

## Observed state changes / rejection codes (source-derived)

- Skipping a notice or underpaying does not drop the rent: the unpaid contracted rent remains in `contractedLeaseRentCents` and therefore in the obligations liability until an installment settles.
- The audit bucket is intentionally not summed into NAV; an auditor must not add `leaseRentLiability` on top of obligations or it would double count. No tool rejection code is involved — this is a scoring invariant.
- Score effect: higher contracted rent lowers NAV in both bases; bankruptcy is driven by `bankruptcyReason`'s fixed precedence rather than by the lease bucket alone.

## Assessment

Liability truth holds. Note for the audit record: crop-share settlement floors flex rent at `agreement.annualRentCents` (`lease-engine.ts:1065-1068`), which keeps the NAV obligation from being undercut when the reported revenue is low.
