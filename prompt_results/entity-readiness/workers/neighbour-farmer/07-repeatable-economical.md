# Stages 7, 12 — Complaints, repeatability and economics (Repeatable and economical gate)

Gate: **Repeatable and economical** — a second cycle works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults.

## Evidence matrix — complaints and relationship health (stage 7)

| Check | Source | Result | Evidence |
|---|---|---|---|
| Drift risk function | `driftComplaintRisk` (`engine/community.ts:984`): per-neighbour sensitivity (farm 0.7), proximity `1/(1+d²)`, wind factor, alignment, buffer mitigation, capped 0.9 | Real; Hansen contributes whenever corn is sprayed | `source-verified` |
| Drift risk live caller | `field-work.ts:370` spray hold; `observe-views.ts:5787` observation; `get_drift_risk`; `crop-interventions.ts:414` | Live | `source-verified` |
| Drift → persisted complaint | `recordDriftComplaintAtMagnitude` (1107) → `recordNeighbourComplaint` (791): standing delta `complaintStandingDelta('drift', m)`, complaint count +1, record appended (≤64), reputation mirrored | Real | `source-verified` |
| Spray complaint notice | `SPRAY_DRIFT_COMPLAINT` notice with `neighbourId` (`crop-interventions.ts:432`) → `communityAlerts` → `respond_to_complaint` | Actionable | `source-verified` |
| Other complaint sources | Night events, wildlife, security, nuisance and apiary bee complaints call the same writer (`community.ts:1405, 1647, 1767, 1803`; `bees.ts:2228`; `livestock-husbandry.ts:1771`) | Live | `source-verified` |
| `file_complaint` | farm-filed complaint: kind must be one of 6, magnitude clamped 0.5..1.5, replay-safe per record id, no evidence/cost gate (NF-15) | Real | `source-verified` |
| `respond_to_complaint` | consumes the record/notice, charges `max(100, |delta|×100)` to `repairs`, restores `min(12, |delta|)`, emits `COMPLAINT_RESPONDED` | Real recovery | `source-verified` |
| Escalation on repetition | `complaints` counter increments but no rule reads it for pricing, refusal or consequence | **Log-only escalation** | `source-verified` |
| Relationship decay | none | Satisfies "neglected does not silently recover" | `source-verified` |

## Evidence matrix — repeatability and economics (stage 12)

| Check | Result | Evidence |
|---|---|---|
| Second-season durability | `standing`, `complaints`, `complaintRecords`, `communityEquipmentLoans` all live in `FarmState` and are never reset by tick/night/year | `source-verified` |
| Guard paths fail safely | all reject paths return the input state; donation replay refused; slot overbook refused; loan mismatch refused | `source-verified` |
| One-time postings | ledger writes go through `postLedgerEntry`/`sellSpotLot` once per call; donations have engine-derived transfer ids | `source-verified` |
| Fixed-seed 365-day run | not executed (no dispatcher authorization); terminal-state reachability unproven | — |
| Economic viability | not measured. Source-level economics that a 365-day run would need to price: standing NAV ±400 c/point/neighbour (max ±2,000 c), sell premium ≤+5% of spot quote, buy discount ≤5% of catalog base, equipment fee ≤5,000 c per lend, complaint repair cost ≈ 100 c per standing point. No seed evidence; generic reference profitability does not establish this relationship | `source-verified` arithmetic only |
| Second-cycle checks | no test or artifact run in this pass | — |

## Repeatable-and-economical verdict

Complaints, drift exposure and repair are durable and replay-safe. Repeatability across two seasons and any 365-day terminal state were **not** executed. The relationship's own economic contribution is small (±$20 NAV, ±5% trade terms) and cannot be called viable or unviable from source.

