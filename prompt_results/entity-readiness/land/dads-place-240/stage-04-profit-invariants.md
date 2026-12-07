# Stage 12: profit, invariants and repeatability

Entity `dads_place_240`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Settled | Owned land in holding NAV; land haircut 0.9 on forced basis | `src/farmbench/engine/scoring.ts:1223-1232,801-802` | source-verified |
| Settled | Mortgage liability in NAV obligations | `scoring.ts:1281-1284` | source-verified |
| Settled | Terminal settlement only on forced basis | `season/attempt.ts#terminalSettlementPosting`; `scoring.ts:1430` | source-verified |
| Durable | Parcel invariants | `engine/state/invariants.ts:1420-1421,1548` | source-verified |
| Gap | Mortgage lifecycle | DAD-F01 | source-verified |

## Reconciliation (source arithmetic)

240 ac × 790,000¢ = 189,600,000¢ list; 2% closing = 3,792,000¢; total
193,392,000¢. At the 80% LTV cap the minimum down payment is 38,678,400¢
(≈$386,784); mortgage 154,713,600¢. A sale removes that mortgage from
obligations while crediting net proceeds (DAD-F01), a large potential mint.

## Repeatability

- State persists on `FieldState`/`LandParcelState` with invariant coverage across
  the year boundary; a full 365-day run and second season were **not** executed.
- Reachability is cash-constrained: the opening cash of the standard scenario
  may be below the required down payment, so a correct agent may be unable to
  buy at all on this seed (not verified).

## Verdict

- **Technical:** mostly functional; mortgage lifecycle is the durability defect.
- **Economic:** not established.
