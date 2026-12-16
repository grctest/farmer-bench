# Findings and fixes - unsellable output disposal and liability

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `animals/` and `crops/` audits are historical only. Nothing to mark resolved.

## F-08-01 - Medium - capped spill liability never accrues its remainder
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (uncontained-spill loop), `#wasteLiabilityStamp`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS` (50,000).
- **Persisted before/after**: `waste_liability_posted:<spillId>:<yearIndex>` appended; `fines` debited once at `min(cap, liability)`; `alreadyPostedCents` hard-coded 0.
- **Ledger/NAV effect**: a liability above the cap is partially settled; the remainder never posts in that year (it can re-arm next year at another 50,000).
- **Exact fix**: persist posted cents per spill and stamp per tick, passing the persisted figure as `alreadyPostedCents`; stop when `liability - posted <= 0`.
- **Negative regression**: 200-unit spill -> over successive Nights the full 100,000 is posted, never more.
- **Positive regression**: containment stops accrual and keeps prior postings.

## F-08-02 - Low - waste charges bypass the pay-or-accrue obligation model
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#chargeWasteDuty` and the Night spill posting credit `cash` without checking available cash; contrast `src/farmbench/engine/ledger.ts#payOrAccrue` (used by other fines) and `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`.
- **Effect**: cash can go negative without an `accounts_payable` row; the distress path still applies (`src/farmbench/engine/credit.ts#applyOverdraftDistress`), so the loss is not lost, but the liability is implicit.
- **Exact fix**: route waste duties and capped spill liability through `payOrAccrue` so the uncovered part becomes an explicit payable (or document the negative-cash choice in one place).
- **Negative regression**: zero-cash farm charges a duty -> cash can cover part, remainder in `accounts_payable`, NAV liabilities include it.
- **Positive regression**: with cash, the same entry pays in full and posts no payable.
