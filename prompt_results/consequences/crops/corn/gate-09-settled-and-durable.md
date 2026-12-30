# Gate 9 — Settled and durable

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Pass.** Corn seed, crop effects, harvest lots, sales, drying fees,
storage losses and NAV post once and survive replay/year rollover under the
existing once-keys and state invariants. No duplicate completion, retry or
year-boundary path found that double-books seed, crop inventory or cash.

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 for rollover). Evidence class
`source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `store_grain`, `manage_storage`, `sell_spot`, `settle_elevator`, `sell_direct`, `donate`. |
| Registration / availability | Same as Gates 1–8; all live. |
| Handler | `registry-work-order-planting.ts`; `registry-work-order-harvest.ts`; `scheduler/index.ts`; `registry/storage.ts`; `markets-tool-sell-spot.ts`; `registry/logistics.ts`; `registry/community.ts`. |
| Engine mutation | `applyPlantCompletion`; `applyHarvestCompletion`; `harvestToInventory`; `consumeInventoryQuantity`; `postLedgerEntry`; `postCappedLiabilityOnce`; `mark...` stamps. |
| Scheduler / Night caller | `runTick`; `runSchedulerTick`; `market-system.ts` Night pass; `finance/` Night obligations. |
| Persisted state | `effectData.seedSettled`, work-order status, lot ids (`L-<order.id>`, `L-<order.id>-STRAW`), `ledger.postings`, `finance.cashCents`, `field.cropStand` removal, `field.fieldHistory`, `harvestSummaries` (`fieldId:cropId:yearIndex`), dry-batch records. |
| Observation / alert | `get_observation`, `get_nav_breakdown`, `get_balance_sheet`/`get_cash_flow_statement`; `harvestSummaries` via `manage_harvest status`. |
| Recovery action | N/A (settlement is one-way); `refund`/adjustment only through explicit ledger tooling, no corn-specific path. |
| Buyer / disposal gate | Same as Gate 8. |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav`; `forcedLiquidationBreakdown`; `assertStateInvariants`; `assertLedgerBalanced`. |
| Exact source symbol | `src/farmbench/engine/scheduler/index.ts` (seed settlement lines 1463–1515); `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/grain-handling`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationBreakdown`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | `source-verified`. |

## Once-only / replay evidence

- **Seed** is posted on dispatch only when `seedSettlementRequired === true` and
  `seedSettled !== true`; after posting the order is stamped `seedSettled: true`.
  A duplicate scheduler pass cannot post again. Seed inventory is consumed
  through `consumeSeedInventoryForPlantOrder`, which refuses a shortfall.
- **Harvest** creates the deterministic lot `L-<order.id>` (straw
  `L-<order.id>-STRAW`). The lot removes the stand in the same completion. A
  zombie replay hits the `field.cropStand?.cropId !== crop.id` guard and cannot
  mint a second lot; the scheduler's `failCropSettlement` turns a handler error
  into a failed order rather than a double posting.
- **Dry/aeration** uses `dryerBatchOnceKey` / `recordFinishedDryingBatch` and a
  per-lot-day fan-hour counter (`AERATION_MAX_FAN_HOURS_PER_DAY = 24`).
- **Sales** consume inventory exactly once (`consumeInventoryQuantity`) and post
  `crop_sales` + `cash`/`receivables`; a second sale finds no lot. Elevator
  settlement applies reputation once per ticket through
  `applyReputationTermsToSettlement` / `reputationAlreadyApplied`.
- **Harvest summaries** are keyed by `fieldId:cropId:yearIndex` and validated by
  `assertHarvestSummaryState`; a duplicate completion is ignored/aggregated, not
  double-counted.
- **Night storage** losses are integer-bounded and roll into `quantity`/`valueCents`;
  the next Night reads the same lot, so there is no back-dated re-post.

## Invariant / NAV durability

- `assertStateInvariants` runs after every validated tick and on persisted reads:
  ledger cash equals `finance.cashCents`; journal IDs are unique; `posting`
  sequence advances; crop stand quality ledger is valid; `shatterPct` is not
  separately bounded in the invariant hub (it is clamped by producer).
- `assertLedgerBalanced` and `assertSafeInteger` enforce money/quantity integrity.
- Terminal NAV uses `forcedLiquidationBreakdown` unless the run is a completed
  outcome (`terminalNavCents`); `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85`.
  The harvest lot is removed and cash posted once; the standing crop remains as
  `growing` on an unharvested field (and is over-valued per F3).
- Over a 730-day run, no code resets ledger balances, receivables, liabilities or
  lot grades at the year boundary.

## Caveat

- The source-level guard for repeated harvest is a throw into
  `failCropSettlement`, not an explicit completion marker; it prevents a double
  lot but can turn a truly duplicated completion into a failed order notice. No
  runtime probe was run to observe the exact notice sequence.
