# Stage 6 — Rent settlement and standing in NAV

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `leaseInstallments` two equal payments | `src/farmbench/engine/lease-shared.ts:22-30` | source-verified |
| `leaseRentDueToday` fixed/grazing only | `src/farmbench/engine/lease-engine.ts:334-362` | source-verified |
| Balanced `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | source-verified |
| Installment invariant | `src/farmbench/engine/state/invariants.ts:1161-1188` | source-verified |
| Landlord standing NAV bucket | `src/farmbench/engine/scoring.ts:424-429` | source-verified |

## Complete trace

- Rent posts through double-entry ledger with sequential `POST-` ids; `accountBalanceCents` derives cash.
- Night checks lease rent on `LEASE_INSTALLMENT_DAYS`; flex/crop-share use their own paths.
- Invariant requires two positive installments summing to `annualRentCents` and rejects duplicate active leases.
- NAV prices the named landlord key, not the generic one (LD-01).

## §3 specific checks

- Fixed/grazing rent posts twice/year; flex/crop-share skip `leaseRentDueToday`.
- A rent obligation cannot be paid twice through the replayed due-day check in source.
- Landlord standing reaches NAV via the named key.

## Findings raised here

- LD-01 (High)
