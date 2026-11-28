# Stage 6 — Missed windows (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Scheduled deliveries and `applyDeliveryWindowMisses` at Night produce penalty funds with receivable/cash effects, recovery and year-boundary behavior; result codes are specific and non-destructive.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `applyDeliveryWindowMisses` (Night) | `market-system.ts:743` | source-verified |
| Penalty | `market-system.ts#deliveryMissPenaltyCents:729` | source-verified |
| Market system | `market-system.ts#createMarketSystem` | source-verified |
| Wet-holding clocks | `storage-logistics.ts#advanceWetHoldingClocks:405` | source-verified |
| Result codes | `tool-codes.ts#TOOL_RESULT_CODES` | source-verified |

## Complete trace

- **Public tool/action & schema:** codes `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`, `SLOT_REQUIRED`, `NOT_AT_ELEVATOR` in `tool-codes.ts`.
- **Registration & availability:** n/a (Night engine path).
- **Handler:** Night `createMarketSystem` calls `applyDeliveryWindowMisses` on overdue scheduled deliveries.
- **Engine mutation:** penalty funds posted; standing degraded via reputation.
- **Scheduler/Night caller:** market Night pass; order relative to `settlementSweepsNight`.
- **Persisted state/invariants:** penalties post once; unique scheduled IDs persist across year boundary.
- **Observation/alert:** alerts name the next enabling tool (`schedule_delivery`/`haul_load`).
- **Ledger/NAV settlement:** penalty receivable/cash posts once.
- **Exact source symbols:** `market-system.ts#applyDeliveryWindowMisses/#deliveryMissPenaltyCents`, `tool-codes.ts#TOOL_RESULT_CODES`.

**No finding.** Miss handling and code specificity are source-supported; no runtime probe was run.
