# Stage 4 — Spatial and setback interaction

## Claim under audit

Do food-bank donations and any town-facing setback resolve through this neighbour's persisted 2.5 km distance?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#neighbourIsDriftExposed:554-562` | source-verified | town true before distance check (NB-02) |
| `community.ts#driftComplaintRisk:571-609` | source-verified | 2.5 km weights risk only |
| `community.ts#communityReport:382-428` | source-verified | publishes 2.5 km south |
| source-wide `neighbour-town` search | source-verified (absent) | only in `neighbours.json`; no town-id gate |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | donation to town | kind-based eligibility | gift + standing | n/a | reputation | band + distance | no cash | `community.ts:173-183` | source-verified |
| Gap | town facing setback | no id gate | advisory only | n/a | — | `get_drift_risk` advisory | — | `community.ts:554-562` | source-verified (gap) |

## Verdict

**Partially functional.** Donation eligibility is live; the documented distance has no hard gate (**TO-01/NB-02**). Runtime not re-probed.

## Regression scenarios

Positive: a town donation is accepted under the published kind/distance rule and shows 2.5 km. Negative: a town cash trade is rejected when towns are excluded from the trade allow-list.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
