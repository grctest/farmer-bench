# Gate 09 — Settled and durable

Treatments, repairs, crop sales, liabilities and NAV post once and survive replay and
year rollover, with dispatcher idempotency as a design-doc commitment.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dispatch derives an idempotency key per call so replays cannot double-post | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) — committed-artifact |
| Registration/availability predicate | Completion and construct stamps block duplicate seedbank/stone/wear effects | `src/farmbench/engine/scheduler/zone-commit.ts#stone_pick`, `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId` |
| Handler | Work-order completion settles treatment, wear and crop effects once per order | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seedbank/stone/compaction mutations are idempotent writes (clamped assigns, not increments) | `src/farmbench/engine/scheduler/zone-commit.ts#stone_pick` (`Math.max(0, Math.min(3, ...) - 1)`) |
| Scheduler/Night caller | Night settlement passes post ledger entries once per night close | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stone, seedbank, compaction, wear, lots, liabilities persist across rollover | `src/farmbench/engine/state/types.ts#FarmState` |
| Observation/alert | Duplicate completion cannot re-emit settled effects (state already advanced) | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Recovery action | Second repair claim on restored state cannot double-charge history | `src/farmbench/engine/machinery.ts#repairQuoteCents` (full-condition basis) |
| Buyer/disposal gate | Auction settlement pure on realised gross (deterministic under replay) | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Opening/terminal NAV on both bases; invariants asserted on Night close | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Partially functional
Evidence class: source-verified (dispatcher idempotency: committed-artifact via design doc)
