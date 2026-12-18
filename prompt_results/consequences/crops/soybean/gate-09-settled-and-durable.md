# Gate 9 — Settled and durable

**Verdict: Pass.** Soybean seed cost, harvest cost, drying, storage loss, sale cash, receivables and the N-credit soil change post once and survive replay, snapshot round-trip and year rollover. No double-post was found in the traced paths.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot`/`settle_elevator`/`settle_specialty_contract`, `end_phase`/`end_day`. |
| Registration and availability predicate | Same registry; settlement happens inside handlers and the scheduler/Night passes. |
| Handler | `scheduler/index.ts` seed posting; `crop-completion-harvest.ts`; `markets.ts#sellSpotLot`; `elevator.ts#buildSettlementTicket`; `markets-specialty.ts`. |
| Engine mutation | `postLedgerEntry` writes balanced entries; `finance.cashCents` is recomputed from `accountBalanceCents(ledger,'cash')`; inventory quantity is decremented once. |
| Scheduler/Night caller | `runTick` → scheduler → completion; `market-system.ts` Night settlement; `advanceStoredCropQuality` single nightly shrink writer. |
| Persisted state | Ledger entries, inventory, harvest summaries (`HarvestSummaryRecord`), `specialtyIdentity`, contract `settledLotIds`, work-order `effectData`. |
| Observation/alert | `get_nav_breakdown` reconciles buckets; settlement previews. |
| Recovery action | Replay-safe: re-applying the same order id settles the same effect data rather than a second mutation (`crop-operations.ts`); elevator ticket ids are one row per payment (`elevatorSettlementTicketId`). |
| Buyer/disposal gate | Refusal state is persisted on the lot (`refusalReason`) and cannot be cleared by a caller label. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`, `#computeDetailedNav`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles`; `state/invariants.ts#assertStateInvariants` checks ledger cash = finance cash and term loans. |
| Exact source symbol | `harvest-summary.ts#upsertHarvestSummary` (key `fieldId:cropId:yearIndex`), `#assertHarvestSummaryState`; `drying.ts#dryerBatchOnceKey`; `elevator.ts#elevatorSettlementTicketId`; `crop-operations.ts` order-id-keyed settlement; `state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified. |

**Notes.** The legume N credit is a soil-state change, not a ledger entry, so it is durable via the soil pool and priced into NAV only through the soil-nutrient bucket and the next crop's uptake. Soybean sales use the same spot/elevator/specialty posting seams as other grains; the specialty contract marks `settledLotIds` so a second settlement of the same lot is refused (`ALREADY_SETTLED`).
