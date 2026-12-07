# Gate 8 — Valued and refused correctly

**Verdict: pass (with a low-severity basis divergence).**

Repair, resale, auction and collateral consume persisted condition and history; caller-supplied price/condition is ignored.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine {conditionGain?}`; `sell_machine`; `list_machine_auction`/`settle_machine_auction`; pledge tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`, `#auctionSettlement`, `#auctionRealisedGrossCents` |
| Scheduler/Night caller | n/a |
| Persisted state | condition, engineHours, acquisition date, resaleValueCents, fullConditionValueCents |
| Observation/alert | quote fields returned by the tool |
| Recovery action | n/a |
| Buyer/disposal gate | `src/farmbench/engine/lender.ts#lienSaleGuard` in `machinery-auction.ts`, `machinery.ts`, `structures.ts`, `logistics.ts`, `leases.ts`, `markets*.ts`, `diversification.ts`, `manure.ts` |
| Ledger/NAV settlement | sale proceeds vs `machineBookValueCents`; gain/loss to `other_income`/`equipment_disposal_loss` |
| Exact source symbol | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents` |
| Evidence class | source-verified |

Notes: caller `conditionGain` is bounded only by `100 - condition`, and the charge
scales with the gain, so it cannot mint NAV. `callerAttestationIgnoredArgs`
discards caller condition/price on attested tools.

## Finding G8-1 (Low)

Direct sale (`machineSaleQuoteCents` → `realisticResaleValueCents`, with the 0.25
haircut and hours-based age) and auction (`auctionRealisedGrossCents`, with a
4%/year age curve floored at 0.4, no haircut, plus market noise) price the same
persisted machine on two different bases. Both are condition-derived, but there is
no single valuation authority, so the outlet choice can materially change the
realised value. Not a value mint, but a consistency gap.
