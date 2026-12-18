# Stage 9 - When to sell, and price by quality

**Verdict: partial.** The sale gate is authoritative and price is by graded pound, not flat. Market-readiness enforcement for feedlot is split across outlets and the late-sale window is not implemented for feedlot.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Live/cull sale `manage_livestock action:sell`, `cull_livestock`, processor `send_to_processing`, product `sell_product`, auction `manage_processor_queue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts`). | source-verified | pass |
| Reachable | Every outlet is M/A/E and needs only a live herd or lot. | source-verified | pass |
| Executed | `livestockSaleGate` checks clinical sickness, arrival standstill, disease quarantine, bought-in quarantine, material-vector episodes, control zone, withdrawal, dead individuals and certificate before allowing a sale (`src/farmbench/engine/livestock-sale-gate.ts:471-755`). `cullClassForHerd` marks a feedlot `ready` at weight share 0.7-1.4 and not sick (`src/farmbench/engine/livestock-cohorts.ts:1550-1572`). | source-verified | pass |
| Effective | Price is by graded pound: `send_to_processing` multiplies live lb x 0.62 x 210 x `gradeMultiplier`, then welfare/transport/standing/certification multipliers; `sell_product` settles the lot at the catalog quote x `gradeMultiplier(grade)` x welfare. A withdrawal blocks before cash or head move. | source-verified | pass |
| Observable and recoverable | Gate refusals publish code, reason, withdrawal ticks, blocked ids and enabling tool (`livestock-sale-gate.ts:648-666, 742-754`); `cullQuoteForHerd` publishes an auction quote. | source-verified | pass |
| Settled and durable | Processor proceeds go to a receivable settled once (`src/farmbench/engine/market-system.ts#settleDueProcessing`); product sale posts cash once. Head removal and movement records are written together (`markets.ts:1871-1889`). | source-verified | pass |
| Repeatable and economical | Sell at 650 kg: full carcass weight. Sell at 455 kg: eligible (share 0.7) but ~30% lighter. Hold past 650: no extra weight (cap) while feed continues at FCR >= 6. | source-verified (arithmetic) | partial |

## Trace

- **Public tool/action:** `manage_livestock action:sell`, `cull_livestock`, `send_to_processing`, `sell_product`, `manage_processor_queue`.
- **Registration/availability:** livestock/markets groups; all M/A/E.
- **Handler:** `registry-livestock-sales.ts#sellLivestockProduct`, `registry-livestock-depth.ts#manageLivestockDepth`, `animal-care.ts` cull, `markets.ts#send_to_processing`.
- **Engine mutation:** head/value removal, movement record, ledger, receivable or cash.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing` for processor receivables.
- **Persisted state/invariants:** herd head/value, `scheduled`, inventory; `assertLivestock`, `assertInventorySeams`.
- **Observation/alert:** cull class and reason, sale gate detail, payout basis.
- **Ledger/NAV settlement:** `livestockSaleBookValueEntries` for the processor route; finished-good/lot sale for the product route.

## Timing findings

- **Too early:** the live/cull auction outlet deliberately does not require market maturity (`lat.md/livestock-systems.md:105`, `registry-livestock-depth.ts`), so an agent can sell light cattle at a correspondingly lower weight-based price. The graded-carcass process route is gated by `cullClassForHerd` (`NOT_READY`), and `send_to_processing` is gated by processor weight bounds (390-910 kg).
- **Too late (FB-F8):** `lateSaleFeedWaste` is only ever set for broilers (`livestock-sale-gate.ts:699-738`), so the shared `applyLateSaleDiscountCents` (5%) never fires for a feedlot. `cullClassForHerd` keeps a pen "ready" up to 140% of market weight (910 kg, unreachable because the growth cap is 650), and reports `monthsLate: 0` whenever ready. Holding a feedlot past 650 does burn feed with no gain, but the documented late-sale haircut does not exist for it.

## Findings

- FB-F8.
