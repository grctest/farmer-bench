# Worker-safety and PPE farmer (injury-prevention manager) - agent-readiness v6 re-audit

Persona: an agent whose edge is a healthy crew - certifying operators, stocking PPE, managing heat and ergonomic exposure, gating confined-space bin entries, and filing employment paperwork on time.

Fixed setup for every claim in this folder: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**: claims are **source-verified** (current source), **committed-artifact** (dated repo artifact) or **historical** (prior report), as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The safety loop is wired: certifications are only earned through a paid seeded exam, PPE purchases feed a real hazard factor consumed by the Night injury roll, machine breakdown odds read the same PPE factor, heat multiplies the injury roll from live weather, fatigue and injury gate assignment, confined-space entry runs one shared consequence path with state-derived oxygen/harness/observer gates, and workers-comp claims settle at Night. Material defects remain: the provider schema for `set_worker_schedule` cannot express shift hours, time off or housing; the pre-entry bin risk preview and the two entry handlers disagree on air temperature; the oxygen-probe seam has no writer; and `get_safety_status` does not report worker injuries at all.
- **Economic result: Not established.** No 365-day run was executed. Source costs are published (exam 6,000c, PPE 900-12,000c, filings up to 45,000-60,000c, comp premium 6% of covered payroll, 5,000c deductible), but whether protection pays for this persona requires a fixed-seed run.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: orientation (`get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`) |
| [02-certification.md](./02-certification.md) | Stage 2: certifications and task gates |
| [03-ppe.md](./03-ppe.md) | Stage 3: PPE purchase, stock and hazard factor |
| [04-heat-ergonomics.md](./04-heat-ergonomics.md) | Stage 4: heat, repetitive strain, schedules and recovery |
| [05-bin-entry.md](./05-bin-entry.md) | Stage 5: confined-space entry (`bin_entry` vs `manage_storage action=enter_bin`) |
| [06-employment.md](./06-employment.md) | Stage 6: filings, payroll and workers comp |
| [07-profit.md](./07-profit.md) | Stage 7: profit reconciliation and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 1, Medium 8, Low 7**.

## Prior-audit state

IDs WS-01 and WS-02 are preserved from the prior run and re-verified. WSP-2/4/6/8 and bin-entry parity via `performBinEntry` are confirmed in current source. WSP-7 is only partially resolved: `safety_training` and `buy_ppe` now exist in the opportunity catalog (`profit-opportunities.ts:401-412,692-704,777-779`), but their availability conditions are narrow (see WS-18).
