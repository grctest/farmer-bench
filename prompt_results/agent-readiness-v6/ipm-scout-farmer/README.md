# IPM threshold-scout farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** The IPM decision loop is real in source: free field walks and paid scouting visits write bounded history, degree-day/leaf-wetness/economic-threshold advice is computed from persisted stand state and live weather, the spray booking gate refuses sprays without a fresh matching scout or above-threshold pressure, label and resistance gates run at booking and activation, and beneficial releases suppress named guilds until a broad-spectrum spray. Three gaps were established: the threshold decision is not re-checked when a paused or queued spray is activated, a zone-scoped walk persists a whole-field pressure record, and alert guidance can contradict the booking gate.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed, so threshold discipline versus calendar spraying versus no treatment is unmeasured.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Field status, scouting history, observation |
| [02-scouting.md](02-scouting.md) | Free walk versus paid visit |
| [03-thresholds.md](03-thresholds.md) | Degree-day, wetness, economic threshold |
| [04-treatment.md](04-treatment.md) | Spray booking, activation, label gates |
| [05-alternatives.md](05-alternatives.md) | Beneficials and mechanical weeding |
| [06-trajectory.md](06-trajectory.md) | Resistance state versus projection |
| [07-profit.md](07-profit.md) | Costs, avoided loss, quality and NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Prior-audit status

- M-40-3 (scouting applicability on crops without a pest profile) is treated as resolved per the brief; current `scoutingApplicable` derives from `pestProfileForCrop` (`field-work-resistance.ts:157-162`).
- **H-40-1 does not reproduce as stated.** `pestDegreeDayPressure` has live callers (`observe-alerts.ts:2073`, `observe-views.ts:2715`, `field-work-advisory.ts:232` through `pestAdvisoryPressure` at `pests.ts:925-943`), and `stand.infectionPressure` is persisted by the crop-zone system through `diseaseInfectionPressure` (`crop-zones.ts:1944-1969`, written into the stand at `agronomy.ts:1934-1935`). The documented design is that `pestDegreeDayPressure` stays advisory (`lat.md/precision-agronomy.md:53`). No High finding is carried.
