# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run. Claims **source-verified**; economics are source-based.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | `spray_field` (field_work), `scout_field`, `get_crop_protection_label` (observe), `get_drift_risk` (community/observe) registered once. |
| Reachable | Pass | Field work domain active; a crop must be planted and the product stocked. |
| Executed | Pass | Work orders bind machines/operators; the gate runs at creation and activation. |
| Effective | Partial | Label decisions change blocks, violations, PHI grade, REI entry, drift standing, resistance, cost; buffer can be neutralized (LA-1), annual cap can be beaten (LA-4), zone stage is the field stage (LA-3). |
| Observable | Pass | Warnings, blocks, notices and field status are returned. |
| Settled | Pass | Input consumption, fuel/wear, fines via violations and harvest dockage all post through the ledger. |
| Repeatable | Pass | Mode rotation and second cycles are supported; annual rate resets per season via `sprayRateByProduct` (never reset within the year). |
| Economical | Not established | No run. |

## Cycle arithmetic (source-derived)

- A legal pass consumes `rate x acres` litres at the catalog price, posts fuel/wear, and can be repeated after mode rotation.
- A blocked pass costs nothing but the round; a priced pass books violations that feed the Night inspection lottery (10% draw, 15% escalation per prior offence) - a probabilistic fine, not an immediate cash charge.
- A PHI harvest inside the interval downgrades the lot to sample grade, a real settlement dockage.

## Technical support vs economic viability

- Technical support: **partial**.
- Economic viability: **not established**; the persona's edge is real but unmeasured without a fixed-seed run.
