# Stage 4 — Drift terms

**Question:** does a complete ticket measurably reduce persisted drift exposure, while a vague/blank ticket does not receive the same benefit, and is the path live from `get_spray_stop_status` through settlement to complaints and standing?

**Outcome: Partially functional.** The geometry → deposition → complaint → standing chain is live and the ticket multiplier is wired into the complaint probability on the unzoned settlement path. On the shipped zoned opening the whole chain is skipped (ST-01), and a caller-controlled `bufferM` can zero complaints (ST-04).

## Trace (unzoned settlement path)

| Step | Symbol | Detail |
|---|---|---|
| Field weather | `weather.ts#fieldWeather` (L961), `dailyWeather` (L460) | seeded per-field wind/precip, microclimate profile |
| Wind-scaled setback | `weather.ts#driftSetbackDistanceM` (L1760) | `base + max(0, windMs - 5) * 6` |
| Downwind deposition | `weather.ts#driftDepositionFactor` (L1725) | 0 if target inside buffer or >60° off downwind; decay with distance; wind push up to 12 m/s |
| Geometry | `crop-interventions.ts#sprayPassGeometry` (L262) | `baseBufferM = effectData.bufferM ?? label.bufferM ?? 0`, widened by wind |
| Neighbour exposure | `sprayDriftExposureFromGeometry` (L283) → `driftDepositionFactor` | per-neighbour factor, `SPRAY_DRIFT_EXPOSURE_FLOOR` 0.02 |
| Ticket multiplier | `spray-ticket-terms.ts#sprayTicketDriftMultiplier` (L167) | complete+readback 0.5, complete 0.75, else 1.5 |
| Complaint roll | `crop-interventions.ts#applySprayDriftComplaints` (L344) | `probability = min(1, factor*1.5*driftCover*driftMultiplier*(1+risk))` |
| Persist | `community.ts#recordDriftComplaint` → `#recordDriftComplaintAtMagnitude` (L1073, L1107) | standing delta `complaintStandingDelta('drift', magnitude)`, complaint count, chain |
| Notice | `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` | once-key by id; re-run cannot double-file |
| NAV | `scoring.ts#environmentalQualityBreakdown` (L596) | neighbour standing → `standingCents = (pricedStanding - 50) * 400` |
| Invariant | `state/invariants.ts#assertStateInvariants` | standing bounded 0..100 |

## Ticket buffer behaviour

- `effectData.bufferM` is persisted at booking (`registry-work-orders.ts:2437`) and used at settlement as the base setback (`applySprayDriftComplaints` L381-386).
- It is **not** validated against the label's `bufferM` and has no upper bound: `extractSprayTicketFields` accepts any finite non-negative number (ST-04). A large buffer puts every neighbour inside the buffer → `driftDepositionFactor` returns 0 → no complaint.
- The label check's buffer uses `bufferMRequired`/`zoneBufferM`/`requiredBufferM` (work-order-planning.ts L462-465), not the ticket `bufferM`, so the booked ticket buffer can be smaller than the label buffer and settlement's geometry will then use the smaller value.
- Read-back only changes the multiplier when `complete` is true (`readBackConfirmed` gate in `sprayTicketCompleteness` L83-95).

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| Complete ticket halves complaint odds on the unzoned path | source-verified | `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR` 0.5; `applySprayWorkOrderCore` passes `ticketMultiplier` to `applySprayDriftComplaints` (`crop-operations.ts:1269-1310`) |
| Complete-without-readback gets 0.75; blank gets 1.5 | source-verified | `sprayTicketDriftMultiplier` L167-184; test `chunk-t10-ticket.test.ts` asserts 0.2 vs 0.6 for base 0.4 |
| Drift complaint is once-keyed per order/neighbour | source-verified | notice id guard in `applySprayDriftComplaints` L414-418 |
| Standing drop is persisted and priced into NAV | source-verified | `recordDriftComplaintAtMagnitude` L1124; `scoring.ts:678` (400 c/point) |
| On the default zoned field the complaint path never runs | source-verified / source-derived | `runScheduler` completion gate `!(deGated && deZoned)` (`scheduler/index.ts:2660-2735`); `ZONE_DE_OPS` contains `spray`; every opening field has zones (`scenario.ts:733-745`) |
| `bufferM` is unbounded and can zero deposition | source-verified | `extractSprayTicketFields` L530-545; `driftDepositionFactor` L1738 (`distance <= bufferM → 0`) |
| Two tolerances disagree at booking time | source-verified | `application-constraints.ts:29,40` (0.35) vs `community.ts:1036,1040` (0.25); callers `field-work.ts:370`, `community.ts:1999` |
| Ticket buffer overrides the label buffer in settlement geometry | source-verified | `applySprayDriftComplaints` L381-386 (`effectData.bufferM ?? label.bufferM ?? 0`) |

## Verdict detail

- **Live**: geometry, deposition, complaint, standing, NAV on the unzoned settlement path.
- **Bypassed by default**: the zoned opening never reaches `applySprayDriftComplaints` (ST-01).
- **Exploitable**: an arbitrary `bufferM` is both "complete" and complaint-proof (ST-04).
- **Inconsistent**: `get_drift_risk` (0.25) vs `spray_field` / observation (0.35) (ST-06); regional vs field weather (ST-10).
