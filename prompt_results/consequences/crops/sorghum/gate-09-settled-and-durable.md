# Gate 9 — Settled and durable

**Verdict:** Partially functional (source-verified). Seed, N, fuel, drying, inventory,
cash, receivables and NAV are posted once through `postLedgerEntry`, replay is guarded by
ticket/work-order state and invariants run per tick. The economic settlement omits the
sorghum per-point wet dock (F-02), so cash is under-deducted for 14–18 % lots.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_field`, `fertilise_field`, `harvest_field`, `manage_storage`, `sell_spot`, `settle_elevator`, `get_nav_breakdown` |
| Registration / availability | `TOOL_REGISTRY`; `get_nav_breakdown` read-only |
| Handler | `applyPlantCompletion` (seed), `applyFertilizerWorkOrder` (N), `applyHarvestCompletion` (inventory), `settle_elevator`/`sell_spot` (cash), `manage_storage` drying/fan costs |
| Engine mutation | `applyCropNutrientUptake` (`crop-nutrients.ts:189`), `cumulativeBetaUptake` (`nutrient-demand.ts:613`), `postLedgerEntry` (`ledger.ts:150`), `computeNav` (`scoring.ts:1141`), `scoreFarmRun` (`scoring.ts:1408`), `assertStateInvariants` (`state/invariants.ts:256`) |
| Scheduler / Night caller | `tick.ts#runTick` (`:83`) calls `assertStateInvariants`; `settleAgronomyCharges` posts fuel/repair; `market-system.ts` Night shrinks inventory once per day |
| Persisted state | `ledger` entries, `finance.cashCents`, receivables, `state.inventory`, `market`, `field.soil` nutrient pools |
| Observation / alert | `get_nav_breakdown`, `get_inventory`, `get_finance_summary` |
| Recovery action | repay, dry, sell; no re-post |
| Buyer/disposal gate | `buildSettlementTicket` (`elevator.ts:884`) lines-vs-net; `ALREADY_SETTLED` on duplicate ticket |
| Ledger/NAV | `postLedgerEntry` once per event id; `computeNav` marks the same persisted cash/inventory/debt; `assertStateInvariants` checks finite bounds, reference resolution and money consistency |
| Symbols | `postLedgerEntry` (`ledger.ts:150`), `computeNav` (`scoring.ts:1141`), `scoreFarmRun` (`:1408`), `assertStateInvariants` (`state/invariants.ts:256`), `buildSettlementTicket` (`elevator.ts:884`) |
| Evidence class | source-verified; no runtime probe |

## Once-only mechanisms

- **Seed:** charged on order binding (`isBoundWorkOrder`) — queued orders do not charge.
- **N fertilizer:** posted by `applyFertilizerWorkOrder` on completion; duplicate
  completion is guarded by order status transition.
- **Harvest:** `applyHarvestCompletion` runs on the single active→complete transition and
  mints one lot via `harvestToInventory`.
- **Drying:** `dry_batch` batch identity + `dryingFeePaidCents`; settlement credits the
  paid amount capped once (`wetLotSettlementAdjustment`).
- **Elevator settlement:** `elevatorSettlementTicketId` dedupe; second call returns
  `ALREADY_SETTLED` (`logistics.ts:1538/1737`).
- **Replay:** completion bits on zone work orders make zone commits idempotent.
- **Invariants:** `assertStateInvariants` invoked each tick and by the facade.

## Gap

Because both sorghum drying/shrink rates are `null`, `wetLotSettlementAdjustment` returns
`dryingFeeStatus: 'unavailable'`, zero fee, zero shrink, full `paidQuantityBu`. The lot is
still paid once and the ledger balances, but the settlement under-deducts vs corn's
published bands (F-02).
