# Stage 5 - Resale share: is DIVERSIFIED_RESALE_SHARE applied in a real sale?

## Intended

60% resale share should price disposal of the digester structure.

## Source

- `DIVERSIFIED_RESALE_SHARE = 0.6` (`diversified-enterprises.ts:268`).
- Applied once at build: `resaleValueCents: round(capitalCents * 0.6)` on the `Anaerobic digester` structure (`:1185-1192`).
- `diversifiedDisposalProceedsCents` (`:420-430`) reads `structure.resaleValueCents` (already condition-adjusted) with no second haircut.
- `retireDiversifiedEnterprise(state, clock, 'digester')` (`:1369-1520`) pays proceeds as `cash` debit / `other_income` credit (`Digester disposal proceeds`), discharges `accounts_payable` per asset under `decommission-discharge:<lifecycle>`, removes the structure and digester record, and refuses `INSUFFICIENT_FUNDS` when cash+proceeds cannot cover the payable.
- Tool: `retire_enterprise` with `target: 'digester'` (`tools/registry/diversification.ts:640-725`).

## Assessment

Works. The share is applied to a real disposal in a real tool, not a helper. Note the structure condition can only fall, so proceeds are ≤ 1,200,000 and the decommission payable is 200,000. No finding.

Runtime: not re-probed.
