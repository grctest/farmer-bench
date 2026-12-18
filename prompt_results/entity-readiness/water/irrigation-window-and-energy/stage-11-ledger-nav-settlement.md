# Stage 11 — Ledger, NAV and settlement

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

Irrigation and water-ops post integer litres and cents once; a denied irrigation posts no cash; the right and its obligations survive NAV and the tick.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `advanceWaterOpsNight` runs Night and stamps guards | `water-operations.ts#advanceWaterOpsNight:463–541`; caller `labor-system.ts#runNightDomainPasses:546` | source-verified | Pass |
| `applyIrrigateCompletion` posts utilities debit / cash credit once | `water-rights.ts:2072–2089`; `ledger.ts#postLedgerEntry:150–219` (balanced, onceKey, closed-ledger guard) | source-verified | Pass |
| `irrigate_field` / `winterise_irrigation` route to these completions | `field-work.ts:482–499`; `crop-completion.ts:1769–1773` | source-verified | Pass |
| `manage_water_ops` posts frost-arm/pivot-service/trough costs through `pay()` | `water-operations.ts#armFrostProtection:354`, `#servicePivot:662`, `#checkStockWater:579` | source-verified | Pass |
| Denied irrigation posts no cash | `applyIrrigateCompletion:1743–1795` early returns before ledger; `assertIrrigationOrderGates` returns refusal state unchanged | source-verified | Pass |
| `usedMl`, event, soil water and ledger persist | `applyIrrigateCompletion:1933–1993, 2072–2089`; `#assertWater` bounds them | source-verified | Pass |
| Right contributes to NAV / obligations without double count | `scoring.md/docs` (land/water assets in `computeDetailedNav`, land-enterprise receivable removed from raw sums) | source-verified (documented authority) | Pass |

## Complete trace

- **Exposed:** the settlement functions are engine helpers, reached only through registered tools (`irrigate_field`, `manage_water_ops`, `winterise_irrigation`, `repair_burst_pipe`, `buy_water_right`). No separate "settle" tool is exposed to the agent.
- **Reachable:** work orders bind machine/operator resources before becoming chargeable (`maybeActivateCropWorkOrder`/`activateOperationWorkOrder`), so a proposal the scheduler cannot run is not silently paid for.
- **Executed:** the scheduler's `recordCompletedWorkOrder` invokes `applyCropWorkOrderCompletion` → `applyIrrigateCompletion`. It re-checks the burst gate, re-resolves the right/well, clamps to remaining right/capacity, computes the tariff from the persisted right, and posts a balanced `utilities`/`cash` pair for whole-safe-integer cents. `costCents <= 0` skips the posting; `appliedMm <= 1e-9` posts nothing at all.
- **Effective:** cash decreases by exactly the event's `costCents`; the right's `usedMl` grows by `volumeMl`; soil water, per-zone settlement and an `IrrigationEventState` persist. Denials leave all four untouched.
- **Observable and recoverable:** notices carry the clamp, waste, pivot-uniformity, caller-input-ignored and over-allocation facts; `get_water_status` and `fieldDecisionProjection` sum persisted `irrigationEvents[].costCents` for the agent. Ledger memos (`Irrigate <order.id>`, `Buy water right`, `Burst irrigation pipe repair`) make postings auditable.
- **Settled and durable:** `#postLedgerEntry` validates balanced debits/credits, supports `onceKey` and rejects postings at a closed watermark; the irrigation cash decrement is applied in the same handler state update, once per completion. `#assertWater` and the registry-derived money sweep bound the postings across ticks and year boundaries.
- **Repeatable and economical:** replaying a completion cannot double-post (work-order lifecycle plus unique notice ids; winterisation and burst have explicit stamp/marker guards). Per-pass cash impact is a few cents to a few dollars, dominated by the right purchase.

Finding raised at this stage: none. NAV scoring is documented as single-authority and lien-agnostic; the water right's cash/asset treatment is consistent with `scoring.md`.
