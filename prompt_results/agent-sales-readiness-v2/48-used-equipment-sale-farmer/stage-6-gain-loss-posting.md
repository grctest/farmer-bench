# Stage 6 — Gain/loss posting

The sale posts a balanced four-leg ledger: cash debit, equipment credit for carrying value, and the difference split between `other_income` (gain) and `equipment_disposal_loss` (loss). The result echoes the basis and both sides of the difference.

## What works

- `sell_machine` builds entries from `proceeds`, `bookValue`, `gainCents = max(0, proceeds − bookValue)` and `lossCents = max(0, bookValue − proceeds)` (`src/farmbench/tools/registry/machinery.ts:553-596`) and posts through `applyEffects` (`:597-606`), which recomputes `finance.cashCents` from the ledger.
- Result data includes `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`:614-629`) — v1's missing reconciliation fields are present.
- Gain/loss is a real P&L effect: `other_income` credit or `equipment_disposal_loss` debit, not a notice.

## What is broken or missing for an AI agent

- **The basis is inconsistent with NAV.** Book value uses `purchaseCostCents` (capped by the equipment ledger) while NAV marks the machine at `resaleValueCents` (`scoring.ts:385`); a sale can report a large accounting loss while NAV drops only slightly (Stage 7).
- No `navDeltaCents` is returned, so the agent cannot reconcile the posted gain/loss to its score change.
- No counterparty standing delta: `adjustReputation` is imported only for contractor booking/cancellation (`machinery.ts:55-58,1346,1431`), not for machine sales.

## How to fix

- Return `navDeltaCents` computed from `resaleValueCents` and the cash credit, and align the reported `gainCents`/`lossCents` basis with NAV or publish both bases explicitly.
- Add a bounded counterparty standing delta if equipment buyers are in scope; otherwise document machinery trades as cash-only.

## Evidence

Source-verified: `tools/registry/machinery.ts:553-606,614-629,55-58,1346,1431`; `effects.ts#applyEffects`; `scoring.ts:371-386`. Runtime probe unavailable (F-08).
