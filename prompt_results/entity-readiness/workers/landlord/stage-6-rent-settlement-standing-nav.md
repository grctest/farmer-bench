# Stage 6 — Payroll analogue: rent settlement and standing in NAV

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Two-installment rent schedule | `src/farmbench/engine/lease-engine.ts:27-32,229-263,406-424` | source-verified |
| Rent settlement structures (fixed/flex/crop-share/grazing) | `src/farmbench/engine/lease-engine.ts:426-552` | source-verified |
| Ledger posting once | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| NAV includes named-lessor standing | `src/farmbench/engine/scoring.ts:426-428` | source-verified |
| Installment invariants | `src/farmbench/engine/state/invariants.ts:1176-1203` | source-verified |

## Complete trace

- `leaseInstallments` splits annual rent into two equal positive amounts; `leaseRentDueToday`/`payableLeaseInstallmentCents` (`:335-371`) drive settlement.
- `postLedgerEntry` posts cash/rent once; `accountBalanceCents` refreshes cash.
- `settle_negotiated_lease` (`leases.ts:365+`) and crop-share settlement (`lease-engine.ts:1023+`) consume persisted lease state.
- `assertStateInvariants` rejects missing installments/zero rent (`invariants.ts:1191-1203`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Rent posts once, settles through cash/receivables — source supports; duplicate-payment guard is in the settle tool (`leases.ts:415` `ALREADY_SETTLED`).
- Standing reflected in NAV — yes (`scoring.ts:426`).
- Double-pay/skip consequence — invariant rejects vanishing installment; skip leaves due obligation.

## Findings raised here

- LD-01 (High) (standing source for negotiation, not rent settlement).
