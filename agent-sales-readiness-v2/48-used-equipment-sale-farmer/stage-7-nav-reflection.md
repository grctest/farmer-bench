# Stage 7 — NAV reflection

Removing a machine and posting cash changes the scored machinery bucket, but the bucket marks the machine at `resaleValueCents` while the realized sale uses the lower condition/hours/age/haircut quote. NAV therefore overstates what the agent can actually recover.

## What works

- `collectRawSums` (`src/farmbench/engine/scoring.ts:371-386`) sums `machine.resaleValueCents` into the machinery bucket (`:384-386`), feeding `computeNav`/`computeDetailedNav` (`:538`). A sold machine is removed from `state.machinery.machines` (`tools/registry/machinery.ts:608-610`), so the bucket drops in the same action.
- Cash from proceeds enters the NAV cash bucket through the ledger recomputation; the dual holding/forced-liquidation bases remain intact ([[lat.md/scoring#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **Basis divergence.** `resaleValueCents = fullConditionValueCents × condition/100` (`machinery.ts:266-294`), with no hours wear, age depreciation or 0.25 sale haircut. `machineSaleQuoteCents` applies all three (`machinery.ts:1132-1139`; `transaction-friction.ts:127-145`). For a used 2,000 h / condition-58 machine, NAV marks ~58% of basis while the sale quote realizes ~21.75% before commission/transport.
- **Repairs raise NAV but not realizable cash one-for-one.** Repair uplift is `B×gain/100` while cost is charged from the current resale basis, so `repairNetNavCents` is positive (`machinery.ts:599-623`), but the sale haircut/age terms eat most of the uplift on exit.
- No `navDeltaCents` is returned by `sell_machine` (result data at `tools/registry/machinery.ts:614-629`), so the score change cannot be predicted from the tool response.

## How to fix

- Mark the NAV machinery bucket from one engine quote (`machineSaleQuoteCents`) or publish a reconciled `resaleValueCents` that already includes hours/age/haircut; keep a separate full-condition basis for repair math.
- Return `navDeltaCents` from `sell_machine` and add a seeded repaired-vs-unrepaired NAV/cash counterfactual ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `scoring.ts:371-386,538`; `machinery.ts:266-294,599-623,1132-1139`; `transaction-friction.ts:127-145`; `tools/registry/machinery.ts:608-629`. Runtime probe unavailable (F-08).
