# Stage 7 — Cancellation, penalties and failure modes

Evidence class for this stage: **source-verified** only.

## Verdict

**Fully functional** (source-verified). The 25% forfeiture, −3 standing, single settlement and every named failure path exist with specific, non-destructive codes and a recovery tool.

## Evidence matrix

| Path | Observed behaviour in source | Basis |
|---|---|---|
| Cancellation penalty | `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-terms.ts:8`); `cancellationPenaltyCents` / `contractorForfeitureCents` = `Math.round(lockedCost × 0.25)` (`contractor-terms.ts:17-24`; `contractor-capacity.ts:522-539`) | source-verified |
| Cancelling party standing −3 | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3` (`contractor-terms.ts:14`); `settleBookingForfeiture` calls `adjustReputation(..., -3, reason, clock)` (`coop-system.ts:820-867`) | source-verified |
| No stand/cash/crew minted | forfeiture removes the scheduled item, debits `contractor_expense` (or books an unpaid obligation when cash is short), and touches no field, inventory or crew-day marker (`coop-system.ts:807-867`) | source-verified |
| Cancel tool | `cancel_contractor_booking` (`machinery.ts:2118-2165`) returns `OK` with `lockedCostCents`, `penaltyCents`, `cancellationPct`; unknown id → `UNKNOWN_BOOKING` | source-verified |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` with `weekIndex`, `neededCrewDays`, `availableCrewDays` in the multi-week window check (`hire-contractor.ts:606-633`), and via `bookContractor` (`:928-951`) with `nextAvailableWeek` | source-verified |
| Missing field | `UNKNOWN_FIELD` (`:313-315`) | source-verified |
| Wrong phase | dispatcher `PHASE_NOT_ALLOWED` for `phase: 'M/A/E'` (`hire-contractor.ts:237`, `dispatcher.ts:1218-1231`) | source-verified |
| Below-quote rate | `VALIDATION_ERROR` (`hire-contractor.ts:876-890` immediate, `:670-690` booked) | source-verified |
| Immediate use without `plant_field` | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (`:283-310`) | source-verified |
| No seed | `plant_field` → `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`, `requiredQuantity`, `availableQuantity` (`input-market.ts:1448-1469`); scheduler emits `SEED_INVENTORY_SHORTFALL` with `order_input` (`scheduler/index.ts:1488-1500`) | source-verified |
| Cold soil | warning `cold_seedbed:<temp>C` below `coldGateC`; hard `COLD_SEEDBED_ZERO_YIELD` at zero predicted quality with `minGerminationTempC` and an advice string (`registry-work-order-planting.ts:1500-1516`) | source-verified |
| External labour disallowed | tool removed by `available: externalLaborAllowed` and `availableToolsForState`; direct call rejected `EXTERNAL_LABOR_DISABLED` (`registry.ts:1109-1111`, `dispatcher.ts:1234-1244`) | source-verified |
| Harness-survivable `RangeError` | `contractorRate(..., <=0)` throws `RangeError('CONTRACTOR_UNAVAILABLE')` (`commercial-helpers.ts:20-22`), which `classifyToolError` would map to `HARNESS_ERROR` + `harness: true` (`tool-codes.ts:1090-1110`) — **but no live tool path reaches it**: every tool caller guards `remaining > 0` (`machinery.ts:435`, `foundation.ts:1014`, `advanced-systems.ts:3195`, `markets.ts:427`, `observe-views.ts:8124+`). The 0% bell is a structured `CONTRACTOR_UNAVAILABLE` result, not a throw. | source-verified |
| Rebooking path | `nextAvailableWeek` + `get_contractor_market` (`observe-alerts.ts:5568`); `nextAvailableWeekForService` re-verifies crew-day capacity, not just nonzero pct (`hire-contractor.ts:204-229`) | source-verified |

## Trace

- Public tools: `cancel_contractor_booking`, `hire_contractor`, `get_contractor_market`, `plant_field`.
- Engine: `settleBookingForfeiture` (`coop-system.ts:807`), `settleDueContractorBookings` (`:1208`).
- Persisted state: scheduled item removed, ledger posting or `obligations` entry (`postUncoveredObligation`), reputation score updated.
- Observation: `CONTRACTOR_BOOKING_FORFEITED` / `CONTRACTOR_BOOKING_EXPIRED` / `CONTRACTOR_BOOKING_WINDOW_MISSED` notices, each carrying the enabling tool and the 25% figure.

## Notes

- The forfeiture path when cash is short posts an unpaid obligation rather than skipping the penalty (`settleBookingForfeiture` `coop-system.ts:834-846`), so lapsing is never cheaper than paying.
- The only thrown error reachable from the exported pure helper is the deliberate `RangeError('CONTRACTOR_UNAVAILABLE')`; that helper is not a tool handler.
