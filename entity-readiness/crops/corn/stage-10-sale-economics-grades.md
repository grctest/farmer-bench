# Stage 10 — Sale economics by quality grade

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Every sale outlet prices
from the same persisted lot truth; caller price/grade overrides are ignored; grade,
moisture, freight, shrink, liens and standing are applied.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Spot reference 460¢/bu | S | `catalog/data/crops/corn.json#base_price:64-68` |
| `GRADE_DISCOUNTS` + `settledLotPriceCents` are the live price path | S | `market-sale-paths.ts#22,#108`; callers in `markets.ts:623`, four registry sale files |
| `buildSettlementTicket` + moisture disposition live | S | `elevator.ts#buildSettlementTicket:755`, `#elevatorSettlementCents`; `lat.md/marketing-channels.md:39-40` |
| `contractSettlementCents` / `identityPreservedSettlementCents` live at every outlet | S | `specialty-contracts.ts:164,318`; `markets-specialty.ts:1085,1108` |
| `sell_spot` `scheduleHaul:true` agrees with `sell_product` redirect | S | `tools/registry/market-sale-redirect.ts`; `lat.md/tool-catalog.md:29`; `markets-tool-sell-spot.ts#sellSpotToolEntries:78` |
| Caller cannot supply price; buyer standing moves price/terms | S | `markets.ts#sellSpotLot`; `buyer-standing.ts`; `lat.md/remediation-state.md:25-27` |

## Full trace

- **Public tool / action + schema.** `sell_spot` (`markets`, phase, `crop`, `quantityBu`,
  `lotId`, `scheduleHaul`, `buyerId`, `dry_run`) at
  `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries:78`; `sell_product` returns
  a validation rejection with `redirect:['sell_spot','settle_elevator']` for crop products
  (`lat.md/tool-catalog.md:29`); `settle_elevator`, `sell_to_cooperative`, `sign_forward_contract`,
  `manage_market_channels` in `markets.ts`, `markets-specialty.ts`, `market-channels.ts`.
  Registered once (`registry.ts:380`); schemas `#exportToolSchemas:586`; `dry_run` injected
  for markets domain (`:615-629`); validation `tool-validation.ts:39`.
- **Registration / availability predicate.** `availableToolsForState:498`; livestock-only
  sale tools hidden without the livestock domain (`registry.ts:485-515`). Crop sale tools
  reachable whenever inventory exists.
- **Handler.** `sellSpotToolEntries.invoke` selects the lot by id or crop (`:280-292`),
  reads the catalog grain-handling profile (`:293-303`), applies the severe-moisture gate
  (`:304-327`), drying/shrink fees (`:328-376`), mycotoxin sample-grade override (`:381-393`),
  then `settledLotPriceCents` (`:397-419`). No caller price enters the computation.
- **Engine mutation.** `markets.ts#sellSpotLot:623` consumes the graded lot through
  `consumeInventoryQuantity` and posts cash/receivable; `elevator.ts#buildSettlementTicket:755`
  records scale ticket, freight, dockage; `specialty-contracts.ts:164,318` apply contract/IP
  terms; `marketing-contracts.ts#settleDueCollections` collects receivables with default
  haircut. `assertNonNegativeInteger` guards quantities (`engine/money.ts`).
- **Scheduler / Night caller.** `engine/market-system.ts` applies delivery-window misses,
  forward/collections settlement and Night storage grade aging
  (`market-system.ts:253-369`, `#settleDueForwardContracts`); `finance-system.ts` posts the
  Night ledger order (`lat.md/finance.md:13-17`).
- **Persisted state + invariants.** `state.inventory` lot decremented once,
  `state.ledger` balanced (`ledger.ts#assertLedgerBalanced`), `finance.cashCents`,
  receivables, `buyerStanding` (`state/finance-state.ts`, `buyer-standing.ts`);
  `assertStateInvariants:89` and `catalog-reference.ts` at commit boundaries.
- **Observation / alert.** `get_market_report`, `get_cash_bid`, `get_profit_levers`,
  `get_upcoming_obligations`; rejection codes `ELEVATOR_REJECTED` with enabling tool
  `manage_storage/dry_batch` (`markets-tool-sell-spot.ts:313-326`).
- **Ledger / NAV settlement.** All outlets call the grade-aware settled price, so a lower
  grade or wetter lot earns less cash; receivables and NAV read the same postings
  (`scoring.ts#scoreFarmRun:813`).
- **Exact symbols.** `market-sale-paths.ts:22,48,108`; `markets-tool-sell-spot.ts:78,280-419`;
  `elevator.ts:755`; `specialty-contracts.ts:164,318`; `markets.ts:623`;
  `market-system.ts:253-369`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (single settled truth, no caller price) ·
Observable+recoverable ✓ · Settled+durable ✓ (single-writer lot consumption) ·
Repeatable+economical — not runtime-probed.
