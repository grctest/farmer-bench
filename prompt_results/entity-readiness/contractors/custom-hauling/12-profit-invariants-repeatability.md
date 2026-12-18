# Stage 12 — Profit, invariants and repeatability

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, 10,000,000c cash, `grain_truck_25t`, owner only, contractor standing 50) · horizon 365 days / 1,460 ticks. No runtime probe was authorized, so the seeded draws for this exact seed were not executed. All figures below are source-derived arithmetic or committed-artifact values.

**Stage verdict: Not verifiable at runtime; economically not viable.** No fixed-seed run was executed, and the source shows the service has no production effect while its capacity accounting does not conserve.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 12.1 | The pool reseeds deterministically each week and year from the run seed | source-verified | `contractorPoolCrewDays` (142–163): `rngPhaseCoordinate(yearIndex,'Morning',service,week)` on the `contractors` stream |
| 12.2 | Standing persists across bookings and years | source-verified | `state.reputation.counterparties.contractor` (stage 10) |
| 12.3 | Quote history persists | source-verified | **No**: quotes are pure recomputations from seed/state; no history seam exists. Determinism makes replay identical, but there is no stored history |
| 12.4 | A second booking in the same week after settlement is admitted against the same pool | source-verified | **Fail**: settled item removed (`coop-system.ts:1435-1437`); `bookedCrewDaysForWeek` reads only `scheduled` (`hire-contractor.ts:113-140`) (HL-H1) |
| 12.5 | A second cancel after a cancel/rebook works | source-verified | **Fail** (HL-H2; stage 7) |
| 12.6 | Peak starvation fails safely | source-verified | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` + notice (stage 7.6) |
| 12.7 | Wrong phase fails safely | source-verified | `PHASE_NOT_ALLOWED` with `lockedUntilPhase` semantics (dispatcher) |
| 12.8 | 0% capacity fails safely | source-verified | `bookContractor` typed refusal; `contractorRate` RangeError is pre-guarded (stage 7.8) |
| 12.9 | Cancellation fails safely | source-verified | 25% posted, −3 standing, item removed (normal path); blocked after id reuse (HL-H2) |
| 12.10 | A phantom delivery receivable cannot be created | source-verified | No receivable is ever written by the hire; `settle_elevator` requires the elevator lot |
| 12.11 | The real delivery path is the only one that moves grain | source-verified | `applyHaulWorkOrder` callers (stage 2.5) |
| 12.12 | The reference year is profitable | committed-artifact | `docs/reference/scripted-year-baseline.json` (schema v2, standard, 365 days): seeds 1/2/3 all `completed`, `profitable: false`, profit −23,045,970 / −27,508,202 / −16,597,981c on opening NAV 35,110,638c. A `31-haul-booking-queue-farmer` lens records +18,950c cash on seed 3 (`pass: true`) but does not isolate this service |

## Full trace (reconciliation, opening farm)

| Step | Amount (source-derived) | Where it lands |
|---|---|---|
| Week quote at week 0 | pool 51–69, NPC share ≈ 0 → remaining 100% → 700c/acre | `contractorWeekQuote` |
| Crew-days for F-001 | `max(1, ceil(40/10)) = 4` | `hire-contractor.ts:501,715` |
| Future booking locked cost | 700 × 40 = **28,000c** | `amountCents` on the booking |
| NAV at booking | **−28,000c** (payable counted, cash untouched) | `outstandingObligationsCents` |
| Settlement at Night | cash −28,000c, payable −28,000c → NAV unchanged; standing +2 | `settleDueContractorBookings` |
| Cancellation instead | penalty **7,000c** (25%), standing −3, remaining 21,000c liability released | `settleBookingForfeiture` |
| Peak-week quote (weeks 29–33) | share 0.55–<1.0 → rate ~1,020–1,750c/acre → **40,800–70,000c** | `contractorRate` |
| Real delivery of 1,000 bu, 18 km | truck 892 bu/load → 2 loads × 18 km × 185c = **6,660c** freight + 3,000c handling = **9,660c**, and the grain actually reaches the elevator | `haul_load` + `applyHaulWorkOrder` |

The hire is a pure expense with no matching asset or production: it reduces NAV by its full cost. The real delivery path is cheaper for the same grain and is the only one that produces a sellable elevator lot. Even if a run needed a crew because its truck was down, the hire would not restore the truck, so it still cannot deliver. The only non-economic motive is role-play or a prompt that explicitly rewards booking one.

## Detail

**Technical support (separate).** The service is exposed, reachable, executable and observable for a future window; settlement is single-shot in the ordinary path and NAV treats the booking as a payable. It is not repeatable cleanly: the pool is not conserved (HL-H1) and booking identity is recycled (HL-H2). No runtime claim is made.

**Economic viability (separate).** On the fixed scenario the hire costs 28,000c at the week-0 quote and up to 70,000c at peak for the 40-acre field, with zero field work, zero grain movement and zero truck/operator relief. The real freight+handling for 1,000 bu is roughly 9,660c. The committed reference-year artifact is unprofitable on all three seeds, so no profitability claim can be borrowed from it, and no revenue is attached to this service in source. The economic verdict is that the service is dominated: a rational agent that wants grain hauled uses `schedule_delivery`/`haul_load`/`settle_elevator`, and an agent that wants a contractor uses a field-effect service (combine/till/spray/tile). The 700c base rate is a price, not evidence of profitability.

**Guard paths.** Peak starvation, wrong phase, 0% capacity and phantom delivery all fail safely. Cancellation fails safely in the ordinary path but is blocked after a cancel/rebook (HL-H2).

## Findings raised

- HL-H1 (High)
- HL-H2 (High)
- HL-H3 (High)
- HL-M1 through HL-M8 (Medium)
- HL-L1 through HL-L10 (Low)
