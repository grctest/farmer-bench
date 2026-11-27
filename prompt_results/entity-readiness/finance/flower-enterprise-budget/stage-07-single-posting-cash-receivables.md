# Stage 07 — Single posting of cash and receivables

**Verdict: Functional for the generic guards; no flower-specific enterprise reconciliation.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `postLedgerEntry` posts each sale once | `engine/ledger.ts#postLedgerEntry`, `assertLedgerBalanced` | Balanced sequential posting; closed ledger refused (CA `finance.md#Ledger`) | S/CA |
| `buildSettlementTicket` reconciles receivables | `engine/elevator.ts#buildSettlementTicket`; `get_contract_settlement` ticket read (`quotes.ts:685-720`) | One ticket per load/sale | S |
| `assertWithholdingReconciled` / `assertStateInvariants` prevent double sale | `engine/labor.ts#assertWithholdingReconciled`; `state/invariants.ts#assertStateInvariants:175` | Structural checks; no graded lot double sale detected in current wiring | S |
| Liens honoured at every flower outlet | `market-channels.ts#lienSaleGuard` at `593`; `markets.ts`, `markets-tool-sell-spot.ts` guard sites | `SALE_REQUIRES_LIEN_RELEASE` on pledged lots | S |

## Complete trace

- **Tools / handlers**: `sell_spot`, `sell_direct`, `sell_product` (redirect for crop lots), `settle_elevator` (rejects bunch lots).
- **Engine mutation**: one ledger posting per successful sale; inventory quantity decremented once.
- **Night caller**: quality decay and any payable wall updates.
- **Persisted state / invariants**: ledger, inventory, `marketSalePaths` counters; invariant hub.
- **Observation / alert**: `get_inventory`, `get_notices`, `get_cash_flow_statement`.
- **Ledger / NAV**: receivables in `computeDetailedNav` (`scoring.ts:585,617`); no flower-specific enterprise ledger (FBE-02).
- **Evidence class**: S/CA; no runtime probe.
