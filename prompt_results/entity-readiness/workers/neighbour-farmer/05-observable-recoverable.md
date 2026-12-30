# Stages 8, 11 — Observation, coaching and failure recovery (Observable and recoverable gate)

Gate: **Observable and recoverable** — observations, status tools, alerts and deadlines disclose state and the next enabling tool; rejection codes are specific; recovery paths work.

## Evidence matrix — observation and coaching (stage 8)

| Observable | Source | Present | Evidence |
|---|---|---|---|
| Standing + band per neighbour | `get_community` → `communityReport` (`engine/community.ts:457`) | yes | `source-verified` |
| Complaint count + records | `get_community` returns `complaints`; `complaintRecords` array | yes | `source-verified` |
| Terms multiplier | `get_reputation('neighbour:<id>').termsMultiplier` | yes | `source-verified` |
| Complaint alert with next tool | `communityAlerts` (`community.ts:1831`) maps complaint notices to `respond_to_complaint`; merged into observation alerts (`observe-views.ts:7658`) | yes | `source-verified` |
| Drift advisory + hold | `get_drift_risk` (`registry/community.ts:1950`) returns risk, `sprayDriftDecision`, crop neighbours, water setback, `enablingTool: spray_field` | yes | `source-verified` |
| Equipment loan readout | `get_community.equipmentLoans`, `communityObservationBlock.equipmentLoans` | yes | `source-verified` |
| Low-standing repair prompt (no open complaint) | no alert or enabling tool is emitted for a low band when no complaint notice exists | **partial** | `source-verified` |
| Neglect does not silently recover | standing only moves on explicit actions; no passive regen | yes (satisfies requirement) | `source-verified` |

## Evidence matrix — failure modes (stage 11)

| Failure mode | Guard path | Recovery | Evidence |
|---|---|---|---|
| Drift complaint | `sprayDriftDecision` hold in `spray_field` (`field-work.ts:370`, `PRECONDITION_FAILED`, `enablingTool: get_drift_risk`); if sprayed while exposed, `crop-interventions.ts:414` files a spray-sourced complaint → standing −12×band×magnitude, reputation mirrored, record persisted | `respond_to_complaint` (costs `max(100, debit*100)` cents, restores ≤12 standing) | `source-verified` |
| Standing collapse (0) | clamped to `COMMUNITY_MIN_STANDING`; no silent reset; persisted | trade +1/+2, complaint response, lend-return +5 | `source-verified` |
| Hostile trade refusal | **does not exist** — no standing threshold on `trade_with_neighbour` (NF-04) | n/a | `source-verified` |
| Unreturned borrowed machine | `dueDay` stored; nothing reads it in tick/night/alerts; overdue is only measured at return (standing +0 instead of +5); machine still usable (NF-02, NF-10) | `return_equipment` can close at any time | `source-verified` |
| Lost elevator slot | `SLOT_FULL` with `booked`, `npcBookedBu`, `capacityBu` and `nextAvailableDay` scan (8 days) | `schedule_delivery` to `nextAvailableDay` | `source-verified` |
| Replay of a donation | `DUPLICATE_DONATION` by engine-derived transfer id | choose a new lot/amount | `source-verified` |
| Complaint response | `UNKNOWN_NOTICE`, `NEIGHBOUR_MISMATCH`, `INSUFFICIENT_FUNDS` | read `get_community.complaintRecords` | `source-verified` |

## Observable-and-recoverable verdict

Drift complaints, food-safety rejections, insufficient funds and elevator overbooking all fail safely with specific codes and named enabling tools. Two advertised failure modes are not real: an unreturned machine carries no penalty or alert, and a hostile neighbour never refuses a trade. Recovery of goodwill is actionable only when a complaint exists; there is no guidance path for a low band without one.

