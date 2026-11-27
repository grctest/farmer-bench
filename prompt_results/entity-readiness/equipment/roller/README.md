# Roller — individual-entity readiness audit

Audit target: the `roller` implement (`Roller`), T1 / 75 hp required / 6.1 m / sole operation `roll`.

Verdict: **Partially functional**. Technical support is **partial**; economic viability is **not verifiable** from a source-only audit (no dispatcher probe was run).

Scope: `/workspace/farmer-bench` only. No source, tests, catalogs, config, or `lat.md/` were modified. Runtime was not re-probed.

## Stage documents

| Stage | Topic | Stage verdict |
|---|---|---|
| [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | Identity, catalog, discovery | Fully functional |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Cash, lease, used condition | Partially functional |
| [stage-3-work-enabled-compatibility.md](stage-3-work-enabled-compatibility.md) | Work orders, tractor/operator, attach/travel | Partially functional |
| [stage-4-field-conditions.md](stage-4-field-conditions.md) | Best/worst field conditions | Fully functional |
| [stage-5-settings-calibration.md](stage-5-settings-calibration.md) | Settings and calibration | Partially functional |
| [stage-6-operation-capacity-refuel.md](stage-6-operation-capacity-refuel.md) | Capacity, buffers, refuel | Partially functional |
| [stage-7-wear-service-breakdown.md](stage-7-wear-service-breakdown.md) | Wear, service, breakdown | Partially functional |
| [stage-8-repair-parts.md](stage-8-repair-parts.md) | Repair, parts, downtime | Partially functional |
| [stage-9-winter-layup-cold-start.md](stage-9-winter-layup-cold-start.md) | Lay-up and cold start | Partially functional |
| [stage-10-crop-interaction.md](stage-10-crop-interaction.md) | Crusting, emergence, residue | Partially functional |
| [stage-11-resale-auction-nav.md](stage-11-resale-auction-nav.md) | Resale, auction, NAV | Partially functional |
| [stage-12-failure-modes-recovery.md](stage-12-failure-modes-recovery.md) | Guards and recovery | Partially functional |
| [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Profit, invariants, repeatability | Not verifiable |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (1 Critical, 3 High, 6 Medium, 3 Low), exact fixes and regression scenarios.
- [verification.md](verification.md) — persona, evidence classes, gate matrix, probe authorization statement, and what was / was not verified.

## Evidence classes

- **source-verified** — formed by reading current `src/` in this session.
- **committed-artifact** — dated committed doc/reference (design intent, not proof of today's behavior).
- **runtime-probed** — a live dispatcher run executed in this session. None were executed.
- **historical** — prior audit content, used only to preserve IDs/probes.
