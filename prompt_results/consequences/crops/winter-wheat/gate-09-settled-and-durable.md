# Gate 9 — Settled and durable

**Verdict: Fully functional** (source-verified for the year-0 planting; the
second-season case is the F1 reachability caveat).

Autumn costs post in crop year 0, summer harvest revenue posts in crop year 1,
each once, through the double-entry ledger; NAV carries the growing stand and
the harvested inventory across the Day-365 save boundary without double posting;
replay is hash-identical.

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `plant_field`/`spray_field`/`fertilise_field` (autumn costs), `harvest_field` (summer revenue), `manage_storage`, `sell_spot`/`settle_elevator`, `get_nav_breakdown`, `get_balance_sheet`. |
| Registration / availability predicate | Standard phase predicates; harvest gated by maturity/window/frost. |
| Handler | Work-order creators + market/settlement handlers. |
| Engine mutation | `applyPlantCompletion`/`applySprayWorkOrder`/`applyFertilizerWorkOrder` post costs; `applyHarvestCompletion` → `postHarvestLedger` (grain/straw lot book value, repairs, harvest cost); `sellSpotLot`/`settle_elevator` post cash. |
| Scheduler / Night caller | `createSchedulerSystem`; `runTick`; `createMarketSystem` (storage ageing). |
| Persisted state | `state.ledger.postings`, `state.finance.cashCents`, `state.inventory` lots, `field.cropStand`, `field.fieldHistory`, `state.extendedSystems.harvestSummaries`. |
| Observation / alert | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement` read the ledger; no synthetic or preview revenue. |
| Recovery action | n/a for settlement; recovery costs are separate once-keyed postings. |
| Buyer / disposal gate | Ticket built once per lot; `settledLotPriceCents` is the price authority. |
| Ledger / NAV settlement | `postLedgerEntry` (double-entry); `computeNav` values cash, inventory, growing stand; `reconcileNavBreakdown` checks the residual. |
| Exact source symbols | `engine/ledger.ts#postLedgerEntry`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger`; `engine/harvest-summary.ts#upsertHarvestSummary`; `engine/scoring.ts#computeNav`, `#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/elevator.ts#buildSettlementTicket`; `season/attempt.ts#terminalSettlementPosting` (forced basis only). |
| Evidence class | source-verified + committed-artifact (`tests/unit/wheat-730d-replay.test.ts`). |

## One-time settlement and durability (source-verified)

- **Autumn cost posting** — planting, spray and fertilise work orders each post
  once keyed by the work-order id; the completed effect data is the replay
  guard (`applyCropWorkOrderCompletion` re-applying the same order id settles
  the same effect rather than a second mutation).
- **Harvest revenue** — `applyHarvestCompletion` mints the grain lot and (when
  `recoveredStrawKg > 0`) the `straw-bedding` lot; `postHarvestLedger` mints
  each lot once under the deterministic id `L-<order.id>` / `L-<order.id>-STRAW`
  and posts the harvest cost/repair entries once.
- **Harvest summary idempotency** — `upsertHarvestSummary` keys on
  `fieldId:cropId:yearIndex`; a completion whose order id already owns the key
  returns the series unchanged, so a duplicate completion cannot double-count
  revenue or cost.
- **Year-365 boundary** — `advancePhase` only advances the clock; `computeNav`
  marks the standing crop via `growingCropValueCents` in year 0 and the
  inventory lot in year 1; no boundary path posts or drops a ledger entry.
- **Save boundary / replay** — the committed `wheat-730d-replay.test.ts` pins a
  canonical boundary snapshot (stand stage, vernalization, seedbank, lots,
  ledger count/hash, cash) that is byte-identical across repeated hashes and a
  JSON reload, and refuses a 365-day harvest with no lot/cash/ledger movement.
- **Terminal settlement** — `terminalSettlementPosting` applies only on the
  forced-liquidation basis and returns `undefined` for holding attempts, so no
  duplicate terminal mark.

## Caveat

The second cross-year season cannot be settled because the harvest window is
pinned to absolute year 1 (F1). The first season (year-0 planting, year-1
harvest) settles once and durably.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon / 730-day cross-year; evidence class
source-verified + committed-artifact._
