# Gate 9 — Settled and durable (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon;
730-day horizon for rollover durability.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | Every mutation tool above; replay is a caller retry with the same `callId` or identical arguments (`dispatcher.ts#invokeTool`). |
| Registration and availability predicate | `registry.ts#availableToolsForState`. |
| Handler | Plant/harvest/storage/sale handlers named in Gate 2. |
| Engine mutation | Work-order effects, inventory, ledger, finance cash. |
| Scheduler/Night caller | `runScheduler`; `finance-system.ts#createFinanceSystem`; `market-system.ts`. |
| Persisted state | `state.ledger` postings, `state.finance.cashCents`, `state.inventory`, `state.harvestSummaries`, work-order status. |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, notices. |
| Recovery action | Re-issue with a fresh id; reconcile via the ticket. |
| Buyer/disposal gate | Unchanged at replay. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `scoreFarmRun`; forced-liquidation `terminalSettlementPosting`. |
| Exact source symbol | `postLedgerEntry`, `seedSettled`, `elevatorSettlementTicketId`, `hasHaulReceipt`, `dryerBatchOnceKey`, `commitZone`, `computeNav`, `scoreFarmRun`. |
| Evidence class | source-verified. |

## Once-only guards verified in source

| Effect | Guard |
|---|---|
| Planting seed expense | `seedSettled` marker on the order; a bound order charges once (`markPlantingSeedSettled`) |
| Zone plant/harvest effect | Zone commit bit; re-entry returns the identical state (`crop-zone-commit.ts`) |
| Harvest lot | Deterministic `L-<order.id>` (whole field) or `L-<field>-<zone>-<crop>-Y<year>` (zone) |
| Elevator ticket / payment | `elevatorSettlementTicketId` persisted; a retry echoing the lot or receipt is refused (`elevator.ts`) |
| Haul received lot | `L-<order.id>-ELEV` plus `hasHaulReceipt` |
| Dryer fuel / fee | `dryerBatchOnceKey`, `dryerBatchFeeOnceKey` |
| Sale | Inventory consumed pro-rata; balanced cash/receivables and crop_sales entry |
| NAV | Recomputed from state; terminal settlement posts payouts only on the forced basis |

## Durability

- Ledger entries and cash survive day 365/730 (no reset in `advancePhase`).
- Receivables, payables, debt and obligations are carried in state.
- The lot's `storageQuality`, moisture and grade survive rollover.
- Harvest summaries are retained four crop years by `harvest-summary.ts` and are
  invariant-checked (`assertHarvestSummaryState`).
- **Gap:** a zoned harvest never writes a harvest summary (only the whole-field
  `applyHarvestCompletion` and the flower cut path call `upsertHarvestSummary`),
  so the year recap and `manage_harvest status` omit the hybrid's zoned crops.
  Finding F10.
- **Gap:** a zoned harvest lot carries no variety/programme identity, so a later
  settlement cannot reconstruct the hybrid identity from the lot. Finding F10.

No double-post path was found in source for seed, harvest, drying or sale under
duplicate completion or replay. The gate is Partial on the two durability gaps
above, both on the default zoned path.
