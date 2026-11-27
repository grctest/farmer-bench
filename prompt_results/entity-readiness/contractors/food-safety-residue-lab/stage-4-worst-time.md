# Stage 4 — Worst time to engage and failure consequences

**Stage verdict: Partially functional.** Marketing during an active withdrawal or with a positive screen does reject the sale and can levy the 30,000-cent fine; raw milk is additionally blocked by withdrawal/SCC/cooler gates. But the apiary block is withdrawal-only (not a chemical-residue flag), and repeated rejected attempts re-post the fine.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Positive screen rejects the lot and finances a fine | source-verified | `registry-livestock-sales.ts:463-528` (`RESIDUE_REJECTED`, `postLedgerEntry` fines/cash) | PASS |
| Missing/early sale blocked by withdrawal | source-verified | `livestock-sale-gate.ts:292-310` (`WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`), `registry-livestock-sales.ts:220-253,559-609` | PASS |
| Milk rejection specific code (positive screen / SCC / cooler) | source-verified | `registry-livestock-sales.ts:588-607`; risk = 0.65 under withdrawal (`food-safety.ts:111,140-142`) | PASS |
| Late/forged result cannot bypass gate at phase boundary | source-verified | Outcome coordinate has no day/phase (`food-safety.ts:147-162`); no caller outcome arg | PASS |
| Honey sale blocked on unresolved residue issue | source-verified | `apiarySaleBlocked` only reads `honeyWithdrawalUntilTick` (`food-safety.ts:397-411`); `chemicalResidueViolation` only changes grade/standing (`apiary-quality.ts:611`, `registry-apiary-harvest.ts:280`) | **FAIL (FSL-06)** |
| Fine posts once per violation | source-verified | No residue-fine marker; `livestockEvasionFines` marker exists for a different fine (`livestock-sale-gate.ts:33,184-228`); idempotency key includes round (`dispatcher.ts:775-792`) | **FAIL (FSL-03)** |

## Full trace

- **Public tool/action + exact schema.** `sell_product`, `sell_spot`, `sell_direct`, `sell_to_neighbour`, `send_to_processing`, `sell_bulk_lot` (all in `markets`/`markets-specialty`/`market-channels`/`community` groups). Generated schemas admit `product`/`product_id`, `qty`/`quantity`, `lotId`, `channel`, `pickupDay`. No caller `passed`/`residueResult` argument is admitted or trusted.
- **Registration / availability predicate.** `marketsToolEntries` (`registry.ts:149`), `communityToolEntries` (`:182`), `specialtyMarketToolEntries` (`:151`); livestock-domain gating for `sell_product` (`registry.ts:493`).
- **Handler.** `sellLivestockProduct` rejection branch (`registry-livestock-sales.ts:463-529`); `honeyTradeBlocked` (`registry-apiary-harvest.ts:35-51`); `neighbourSaleBlock` (`engine/community.ts:214-249`); `marketChannels` honey block (`registry/market-channels.ts:493`); `markets.ts:613-619`.
- **Engine mutation.** On failure: `recordViolation` (`compliance.ts:814`), fine ledger post (`registry-livestock-sales.ts:471-501`), `counterpartyStanding['livestock_buyer'] -= 10` (`:510-514`); no inventory/cash revenue. Positive screen derives from `residueTestOutcome` (`food-safety.ts:163-180`).
- **Scheduler/Night caller.** None for rejection; synchronous in the sale tool. `runTick` advances the withdrawal clock (`tick.ts:95-101`).
- **Persisted state + invariants.** Violations appended to `extendedSystems.compliance.violations` (`compliance.ts:826-834`); no residue-fine dedupe key. `assertStateInvariants` (`invariants.ts:89`) does not cap residue violations by lot.
- **Observation/alert.** `get_residue_status` previews `failedLotIds`/`fineCents` (`quotes.ts:671-688`); `get_food_safety_status` shows `saleBlock` and holds (`w3-read-tools.ts:420-428`). Rejection data includes `reason`/`riskPct`/`fineCents`/`lotId` (`registry-livestock-sales.ts:518-527`).
- **Ledger/NAV settlement.** Fine is balanced `fines` debit / `cash` credit only when `cashCents >= fineCents` (`registry-livestock-sales.ts:471-490`); `INSPECTION_FINE_CENTS.residue_test = 30000` (`compliance.ts:770`). Blocked lots excluded from receivables.
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-03 (High)** — residue fine not idempotent across rejected attempts.
- **FSL-06 (Medium)** — apiary block is withdrawal-only; chemical residue issue is graded, not blocked.
