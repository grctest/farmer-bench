# Stage 7 — Cancellation, penalties and failure modes

## Verdict

**Partially functional** (source-verified). 25% forfeiture and −3 standing are
correct and single-shot, and the failure codes are specific. A fulfilled drill
can still be cancelled for 25% (F-02) and cancellation is external-labour
gated (F-14).

## Scope

Verify `CONTRACTOR_CANCELLATION_PCT = 0.25`, `cancellationPenaltyCents`, −3
standing, no minting, and every named failure path.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Term constant | `contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT` (line 8) | `0.25`; re-exported by `contractor-capacity.ts` and `coop-system.ts` | source-verified |
| Penalty helper | `contractor-capacity.ts#cancellationPenaltyCents` (line 522), `contractor-terms.ts#contractorForfeitureCents` | `round(lockedCost * 0.25)` | source-verified |
| Cancel tool | `machinery.ts` `cancel_contractor_booking` (order 72.5, line ~2118) | `phase: 'M/A/E'`; finds a `contractor_booking` by id; calls `settleBookingForfeiture` | source-verified |
| Forfeiture | `coop-system.ts#settleBookingForfeiture` (line 808) | Debits `contractor_expense` + credits cash when affordable, else `postUncoveredObligation`; removes booking; `adjustReputation(..., -3)`; appends `CONTRACTOR_BOOKING_FORFEITED` notice | source-verified |
| No minting | same | No stand/seed/cash/crew-day is created; second cancel → `UNKNOWN_BOOKING` | source-verified |
| Lapse path | `coop-system.ts#settleDueContractorBookings` (line 1208) | >7 days stale, >3 deferrals or missed `endDay` → same 25% / −3 forfeiture | source-verified |
| Rejection notice | `hire-contractor.ts#withContractorRefusalNotice` (line 86) | `CONTRACTOR_UNAVAILABLE` refusal appends a notice naming `get_contractor_market` | source-verified |

## Failure-path matrix

| Path | Code | Enabling tool / follow-on | Evidence |
|---|---|---|---|
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` | `get_contractor_market`; `nextAvailableWeek` | source-verified |
| Missing fieldId | `UNKNOWN_FIELD` | supply a real field | source-verified |
| Wrong phase | `PHASE_NOT_ALLOWED` (dispatcher) | `advance_one_day` | source-verified |
| Below-quote rate | `VALIDATION_ERROR` | read `quotedRatePerAcre` | source-verified |
| Immediate drill use | `ENABLING_TOOL_REQUIRED` | `plant_field` | source-verified |
| No seed | `INSUFFICIENT_INVENTORY` | `order_input` | source-verified |
| Cold soil | warning `cold_seedbed` or `COLD_SEEDBED_ZERO_YIELD` | `plant_field` / warmer day | source-verified |
| External labour off | `EXTERNAL_LABOR_DISABLED`; tool hidden | — | source-verified |
| 0% remaining | typed `CONTRACTOR_UNAVAILABLE` (no thrown RangeError on public paths) | `get_contractor_market` | source-verified |
| Cancel after enablement | currently 25% `OK` — **defect** | should refuse | F-02 |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 25% of locked cost | source-verified | `cancellationPenaltyCents` |
| −3 standing | source-verified | `CONTRACTOR_BOOKING_CANCEL_STANDING` |
| No stand/cash/crew minted | source-verified | `settleBookingForfeiture` |
| Specific failure codes | source-verified | handler + dispatcher |
| Harness-survivable 0% path | source-verified | guarded callers of `contractorRate` |
| Cancel after fulfilment refused | **no** | F-02 |
| Cancel always reachable | **no** when external labour disabled | F-14 |

## Findings

- **F-02 (High):** a booking already fulfilled by `plant_field` can still be
  cancelled for only 25%.
- **F-14 (Low):** `cancel_contractor_booking` is in
  `EXTERNAL_LABOR_GATED_TOOLS`.

