# Findings and fixes

Severity-ranked. All source-verified; no runtime probe was possible because the Bun runtime is not installed in this environment.

## F1 — HIGH: the hub forbids fractional inventory quantities while engine mass-lot writers store them

- Where: `src/farmbench/engine/state/invariants.ts#assertNonNegative` (lines 1468–1474 and the predicate at 1545–1556) requires `inventory.<id>.quantity` to be a safe integer for every unit; `fractionalLabels` only exempts `workOrders.<id>.acres` (line 1531).
- Contradicting writers: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (line 904: `quantity: candidate.quantity - take`, where `take` may be fractional for kg/lb/L sales accepted by `src/farmbench/engine/markets.ts#assertSaleAmounts` line 1148–1158); `src/farmbench/engine/care.ts` (line 676: `Math.round((lot.quantity - takenKg) * 100) / 100`); `src/farmbench/engine/consultation.ts` (line 1010: same two-decimal rounding).
- Why it matters: either a legitimate feed/consultation/mass sale fails its commit with `state contains a negative or unsafe quantity: inventory.L-x.quantity=87.5` (an agent-visible dead end), or those paths are unreachable. `lat.md/crop-operations.md#Value-added processing` explicitly says "Continuous mass units may be fractional", so the hub is the outlier.
- Fix: decide the contract. If mass lots are fractional, add every inventory label whose lot unit is `kg`/`lb`/`L` to `fractionalLabels` and require finite non-negative; if all lots are integer, route every mass write through one rounding helper (largest-remainder, valueCents exact) and add `assertNonNegativeInteger` before storage in `consumeInventoryQuantity`, `care.ts` and `consultation.ts`.

## F2 — MEDIUM: the safe-integer guards are not applied at all inventory writes

- Where: `src/farmbench/core/money.ts#assertNonNegativeInteger` has few engine callers (e.g. `markets.ts` line 1155, `market-sale-paths.ts` via docs); `consumeInventoryQuantity` and the care/consultation writers perform arithmetic and store without a guard.
- Fix: guard at the single write choke points in `storage-logistics.ts`/inventory helpers, so a bad computation throws at its origin with a domain error rather than at the hub with a generic `INVARIANT_VIOLATION`.

## F3 — LOW: "non-negative money" is not the real contract

- Where: `invariants.ts` lines 207–240 require `finance.cashCents` to be a safe integer (signed) while debt/line/loan balances must be non-negative; `money.ts#assertSafeInteger` accepts negatives.
- Why it matters: an auditor or agent following the prompt's premise could wrongly treat negative cash as a bug; the engine models overdraft deliberately (`credit.ts#applyOverdraftDistress`).
- Fix: state the signed-cash contract in the glossary/invariants doc and keep `assertNonNegativeInteger` for physical quantities.

## F4 — LOW: no single rate-to-quantity rounding authority

- Where: per-acre application paths round ad hoc (`Math.round`, 2-decimal rounding, exact subtraction) across `fertilizer.ts`, `soil-variable-rate.ts`, `storage-logistics.ts`, `care.ts`, `consultation.ts`.
- Fix: add one `applyRateToAcres(rate, acres, unit)` helper using half-even (or largest remainder) and use it everywhere a rate becomes a stored quantity.

## Verdict

Money and the t/cwt conversions are safe-integer-clean. The inventory-quantity contract is internally inconsistent between the hub and the mass-lot writers, which is the material finding.
