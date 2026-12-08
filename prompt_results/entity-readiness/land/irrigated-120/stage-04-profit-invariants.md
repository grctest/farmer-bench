# Stage 12: profit, invariants and repeatability

Entity `irrigated_120`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Settled | Owned land enters holding NAV at market value; forced basis haircuts land 0.9 | `src/farmbench/engine/scoring.ts:1223-1232`, `:801-802` | source-verified |
| Settled | Mortgages are liabilities in the NAV obligations bucket | `src/farmbench/engine/scoring.ts:1281-1284`, `:624-625` | source-verified |
| Settled | Terminal settlement applies only on forced basis | `src/farmbench/season/attempt.ts#terminalSettlementPosting`; `scoring.ts:1430` | source-verified |
| Durable | Parcel mortgage/prices validated by invariants | `src/farmbench/engine/state/invariants.ts:1420-1421`, `:1548` | source-verified |
| Durable | Leased parcel may not carry a mortgage | `src/farmbench/engine/state/invariants.ts:1548` | source-verified |
| Gap | No repayment path writes the mortgage down; sale erases it | IRR-F01 | source-verified |

## Reconciliation (source arithmetic)

For an owned `irrigated_120` at 680,000¢/acre × 120 ac = 81,600,000¢ list price,
2% closing = 1,632,000¢, total 83,232,000¢.

- Cash purchase: −83,232,000¢ cash, +land asset (revalued from book), mortgage 0.
- Financed at 20% down: −16,646,400¢ cash, mortgage 66,585,600¢.
- Immediate resale (no appreciation) credits roughly the list price net of sale
  closing, **but the 66,585,600¢ mortgage disappears from obligations** because
  the parcel record is removed (`leases.ts:1161-1166`). Net cash swing is about
  +65M¢ against the debt that vanished. This is the IRR-F01 mint; a runtime
  probe would be required to confirm the dispatcher path end to end.

## Repeatability

- Second-season persistence of soil/history/zones/tenure is structurally
  supported: state lives on `FieldState`/`LandParcelState` and is validated by
  invariants across the year boundary.
- `assertStateInvariants` **does** have a known failure on this entity's
  financed path: `buy_land` credits `term_loan` without a `TermLoanState`
  (`leases.ts:875-883`), so `invariants.ts:1158-1164` throws at the next sweep
  (IRR-F01). A cash-only 365-day fixed-seed run was **not** executed, so
  terminal-state reachability is not proven here.
- Correction in the enhancement pass: the earlier "no known failure specific to
  this entity" line contradicted IRR-F01 and is superseded by the paragraph
  above.

## Verdict

- **Technical:** mostly functional; the one durability defect is the mortgage
  lifecycle (IRR-F01/IRR-F02).
- **Economic:** not established. One source-derived exploit exists; entity
  profitability is neither proven nor refuted.
