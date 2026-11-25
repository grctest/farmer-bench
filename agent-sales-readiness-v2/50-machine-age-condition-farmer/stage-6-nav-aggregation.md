# Stage 6 — NAV aggregation

A repaired machine's higher `resaleValueCents` enters the scored machinery bucket, so repairs do reach NAV. The bucket's basis, however, omits hours/age/haircut, so it marks the machine above its realizable sale quote.

## What works

- `collectRawSums` (`src/farmbench/engine/scoring.ts:371-386`) sums `machine.resaleValueCents` into the machinery bucket (`:384-386`) and passes the raw sums to `assembleNav` (`:538`). `computeNav`/`computeDetailedNav` keep the dual holding/forced-liquidation bases ([[lat.md/scoring#NAV and outcomes]]).
- Because `withRecomputedResale` writes the repaired resale into state (`machinery.ts:286-296`), the next NAV snapshot picks it up with no scoring change — verified by source chain, not by probe.

## What is broken or missing for an AI agent

- **NAV mark vs sale quote.** `resaleValueCents = fullConditionValueCents × condition/100` (`machinery.ts:266-294`), while `machineSaleQuoteCents` also applies hours wear, age depreciation and a 0.25 haircut (`machinery.ts:1132-1139`; `transaction-friction.ts:127-145`). For a used 2,000 h / condition-58 machine, NAV marks ~58% of basis but the direct sale realizes ~21.75% before commission/transport.
- **No `navDeltaCents` in the sale result** (`tools/registry/machinery.ts:614-629`), so the agent cannot see how much NAV actually fell.
- **Repair `netNavCents` uses the pre-sale mark**, so a repair that is NAV-positive at the time of repair can still be cash-negative at exit.

## How to fix

- Mark the machinery bucket from a single engine quote (or a reconciled `resaleValueCents` that includes hours/age/haircut) and keep the full-condition basis only for repair pricing.
- Return `navDeltaCents` from `sell_machine` and add a repaired-vs-unrepaired NAV/cash counterfactual to the validity evidence bundle ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `scoring.ts:371-386,538`; `machinery.ts:266-294,1132-1139`; `transaction-friction.ts:127-145`; `tools/registry/machinery.ts:614-629`. Runtime probe unavailable (F-08).
