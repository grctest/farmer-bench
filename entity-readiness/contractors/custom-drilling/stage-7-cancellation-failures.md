# Stage 7 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** The published 25% penalty, −3 standing,
deferral/expiry notices and every named rejection path exist source-live. The
failure is that a cancellation cannot reliably restore a *recoverable* booking
state because the booking's spec is discarded, and the legacy branch silently
burns cash with no failure code.

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona cancels at least one drill booking
to observe 25% of the locked cost and a −3 standing move, then rebooks a later
week.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | source-verified | `contractor-capacity.ts:71` | exact |
| `cancellationPenaltyCents = round(rate × crewDays × 0.25)` | source-verified | `contractor-capacity.ts#cancellationPenaltyCents` :343-354 | :353 |
| Cancelling party standing −3 | source-verified | `machinery.ts#cancel_contractor_booking` :1476-1492 | `adjustReputation(..., -3, 'contractor booking cancelled')` :1489-1491 |
| No stand/cash/crew-days minted on cancel | source-verified | `machinery.ts:1459-1502` | only cash −penalty, ledger, scheduled removal, reputation |
| Peak exhaustion failure | source-verified | `machinery.ts:1100-1110`; `contractor-capacity.ts:283-317` | specific `CONTRACTOR_UNAVAILABLE` |
| Missing field failure | source-verified | `machinery.ts:994-997` | `UNKNOWN_FIELD` |
| Wrong phase failure | source-verified | `machinery.ts:891`; `registry.ts:480-483` | tool absent outside M/A/E |
| Below-quote rate failure | source-verified | `machinery.ts:1115-1128` | `VALIDATION_ERROR` |
| Immediate use without `plant_field` | source-verified | `machinery.ts:971-993` | `ENABLING_TOOL_REQUIRED` |
| No seed / cold soil failures | source-verified | `registry-work-order-planting.ts:1046-1058`, `:930-943` | handler-level codes |
| External labour disallowed | source-verified | `registry.ts:510-512`; `dispatcher.ts:966-979` | hidden + `EXTERNAL_LABOR_DISABLED` |
| Harness-survivable `RangeError` with rebooking path | source-verified | `commercial-helpers.ts:12-14`; `contractor-capacity.ts:301-317`; `dispatcher.ts#classifyToolError` | rejection envelope, not a thrown tool error at the booking stage |
| Cash-sink legacy path | source-verified | `machinery.ts:900-952` | CD-10 |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `cancel_contractor_booking` (domain `machinery`, action `cancel_booking`, phase `M/A/E`, `machinery.ts:1428-1434`) with `bookingId` (aliases `booking_id`/`id` in handler but not schema — CD-06). |
| Registration / availability predicate | Phase M/A/E; not in `EXTERNAL_LABOR_GATED_TOOLS` (`tool-codes.ts:95-100`), so cancellation stays available for recovery even when hiring is disabled. |
| Handler | `machinery.ts:1437-1503`: lookup by id+kind, penalty affordability check :1452-1458, ledger :1459-1475, reputation :1489-1491. |
| Engine mutation | `state.scheduled` filtered :1485-1487; `state.finance.cashCents` reduced :1482; `state.reputation` updated. |
| Scheduler/Night caller | None at cancellation; the item is removed so Night settlement (`coop-system.ts:409-414`) no longer sees it. |
| Persisted state + invariants | scheduled removal, cash, ledger, reputation; `tick.ts:102-103`. |
| Observation / alert | data returns `bookingId`, `service`, `fieldId`, `lockedCostCents`, `penaltyCents`, `cancellationPct` :1494-1501; settlement deferral/expiry notices `coop-system.ts:434-444, 464-474`. |
| Ledger / NAV settlement | Single `contractor_expense` debit / `cash` credit of `penaltyCents` :1459-1475; full locked cost is never charged on cancellation. |
| Exact source symbols | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT#cancellationPenaltyCents#cancellationPenaltyFromCostCents`, `machinery.ts#cancel_contractor_booking#hire_contractor`, `coop-system.ts#settleDueContractorBookings`, `reputation.ts#adjustReputation`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable:** pass — cancellation tool is registered and not hidden by the external-labour gate.
- **Executed / Effective:** pass for the money/reputation effect, subject to CD-06 alias drift.
- **Observable/recoverable:** partial — penalty is specific and non-destructive, but losing the booking spec (CD-13) and the missing awaiting-enablement notice (CD-01) weaken recovery.
- **Settled/durable:** pass — one penalty posting, standing persisted.
- **Repeatable/economical:** not verifiable; no runtime probe.

## Related findings

CD-01, CD-06, CD-10, CD-13.
