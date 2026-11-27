# Stage 1 — Orientation

Intent: status must expose the two published bands, committed acres and the day-90/day-120 duties (`lat.md/land-water#Reconsidered land enterprises`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` aborted each attempt before dispatch. Source-verified only.

**Source symbols inspected:** `publishedLandEnterpriseBands` (`engine/land-enterprises.ts:52-70`), `landEnterpriseStatusView` (`:561-620`), `landEnterpriseAlerts` (`:513-545`; caller `engine/observe-views.ts:2883`), `buildObservation` folding (`engine/observe.ts:504,595`), `get_land_enterprise_status` tool (`tools/registry/land-enterprises.ts`).

- The read path exposes both offerings with per-acre rates, `restrictsCropping`, notice codes, `earlyExitClawbackShare: 0.2` and duty days (`:52-70`), plus live enrollments, duties, acknowledged/breached state and `croppableAcres` (`:606,620`).
- `buildObservation` folds `landEnterpriseStatusView(state)` (`:504`) into the observation (`:595`), and `landEnterpriseAlerts` appends unhonoured-duty alerts to the agent briefing (`observe-views.ts:2883`).
- Day-90 (hunting lease safety) and day-120 (easement stewardship) duties are stamped onto enrollment at booking (`:180-187`).

**Verdict:** `works` — bands, acres, duties and alerts are observable before enrollment.

**Findings:** none functional; runtime proof blocked (F-04).
