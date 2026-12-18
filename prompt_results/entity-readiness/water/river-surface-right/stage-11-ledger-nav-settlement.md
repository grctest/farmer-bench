# Stage 11 — Ledger, NAV and settlement

Verdict: **Fully functional** — energy and purchase post once, denials post nothing, and the right/expiry contribute correctly to NAV. **source-verified**.

## Persona

Seed `7`, ruleset `standard`, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `buy_water_right` posts `land debit / cash credit` once | `tools/registry/water.ts:462-479` | source-verified | pass |
| `applyIrrigateCompletion` posts `utilities debit / cash credit` once | `water-rights.ts:2072-2089` | source-verified | pass |
| denied irrigation posts no cash | `water-rights.ts:1745-1795,1854` | source-verified | pass |
| integer litres/cents | `irrigationVolumeLitres`, `irrigationEnergyCostCents`, `assertWater` | source-verified | pass |
| `advanceWaterOpsNight` / `applyIrrigateCompletion` / `irrigate_field` / `winterise_irrigation` / `manage_water_ops` settle | water-operations, water-rights, registries | source-verified | pass |
| right contributes to NAV; expired zero; 0.7 forced haircut | `scoring.ts#waterRightCapitalCents:390-402`, `#FORCED_LIQUIDATION_HAIRCUTS:1068` | source-verified | pass |

## Complete trace

- **Exposed.** `irrigate_field`, `manage_water_ops`, `winterise_irrigation`, `buy_water_right`, `repair_burst_pipe`, `test_well` (all registered in `TOOL_REGISTRY` with one entry each, uniqueness enforced at construction).
- **Reachable.** `irrigate_field` requires `field_id`+`mm` alternatives; order-time gate passes state-derived drought severity (`field-work-irrigation-gates.ts:64-75`). `winterise_irrigation` books a work order; completion calls `applyWinteriseCompletion` with no direct cash post (the work-order tool owns the 6,000¢ cost).
- **Executed.** Scheduler/Night callers: `applyIrrigateCompletion` from crop-completion on `irrigate_field` completion; `advanceWaterOpsNight` from `labor-system.ts:546`; `settleAgronomyCharges` posts the burst repair once (`agronomy.ts:2177-2192`). `postLedgerEntry` is the single ledger writer (`ledger.ts`).
- **Effective.** Purchase cash −282,000¢ and one `land` debit; irrigation cash −costCents and one `utilities` debit; right `usedMl` and irrigation event persisted; water state advances field soil. Burst repair posts 65,000¢ once (`burstCostPosted` guard). Denied/burst/blocked paths return before any ledger call (`water-rights.ts:1745-1760,1854`).
- **Observable and recoverable.** Ledger is exposed via `get_balance_sheet`/`get_cash_flow_statement`/`get_nav_breakdown`; notices disclose blocked or clamped passes; enabling tools named.
- **Settled and durable.** `assertSummaryInvariants` runs every tick and `assertStateInvariants` on the Night close (`tick.ts:109-118`); `assertWater` enforces safe-integer event cost and bounded rights/wells. `scoreFarmRun` reports holding and forced-liquidation bases; `waterRightCapitalCents` adds `acres × 1,000¢` per unexpired right and zero once expired; `FORCED_LIQUIDATION_HAIRCUTS.waterRights = 0.7`.
- **Repeatable and economical.** Idempotency keys (`dispatcher.ts:921-962`), once-markers, and integer postings prevent double settlement. Economic caveat RS-04: the residual basis is far below the purchase price and no resale path exists.

## Exact source symbols

`engine/ledger.ts#postLedgerEntry` · `engine/water-rights.ts#applyIrrigateCompletion/#applyWinteriseCompletion` · `engine/water-operations.ts#advanceWaterOpsNight/#pay` · `engine/agronomy.ts#settleAgronomyCharges` · `engine/scoring.ts#waterRightCapitalCents/#FORCED_LIQUIDATION_HAIRCUTS` · `engine/tick.ts#runTick` · `engine/state/invariants.ts#assertStateInvariants` · `engine/state/invariants-sensing-marketing-water.ts#assertWater`.

## Gaps

RS-04 (Medium economic caveat). No double-posting or money-mint finding.
