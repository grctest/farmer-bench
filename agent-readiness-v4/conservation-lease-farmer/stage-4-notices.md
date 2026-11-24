# Stage 4 — Notices and duties (v4)

**Fixed since v3 (CL-03).** The notice-only seam is now a real obligation lifecycle. Each enrollment seeds a `LandEnterpriseDuty` from `LAND_ENTERPRISES[kind].notice` with `dueDay` (easement 120, hunting 90) at `src/farmbench/engine/land-enterprises.ts:16-32,163-170`. `honourLandEnterpriseDuty` (`:328-387`) acknowledges before the due day and writes a notice; overdue acknowledgements return `DUTY_OVERDUE`. `advanceLandEnterpriseNight` (`:390-475`) marks overdue duties `breached` and posts a cash-capped clawback (balanced `accountId`/`cash` entries), wired into the night pass at `src/farmbench/engine/events.ts:570`. `landEnterpriseAlerts` (`:478-515`) escalates due (medium) and breached (high) duties with `enablingTool:'honour_land_enterprise_duty'`. A callable tool `honour_land_enterprise_duty` is registered at `src/farmbench/tools/registry/land-enterprises.ts:71-98`.

**Residual.** None for this stage. Source-verified, runtime not re-probed.

**Fix.** None.
