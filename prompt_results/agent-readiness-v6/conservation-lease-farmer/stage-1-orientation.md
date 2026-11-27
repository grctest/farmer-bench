# Stage 1: Orientation — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — status returns full terms, alerts and clawback previews (not just counts).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Four public tools, once each | `landEnterpriseToolEntries` `tools/registry/land-enterprises.ts:19-140`, spread at `tools/registry.ts:154` | source-verified | pass |
| Correct phases/domain | enroll/terminate/honour `M/A/E` domain `operations` `:26,70,100`; status `*` readOnly `:129-130` | source-verified | pass |
| Valid kinds + bands + duty days | `publishedLandEnterpriseBands` `engine/land-enterprises.ts:53-71` (easement 6500c/acre day 120; hunting 2500c/acre day 90) | source-verified | pass |
| Full alerts and terms in status | `landEnterpriseStatusView` `:600-627` returns enrollments, alerts, bands, validKinds, clawbackPreviews, enrolledAcresByField; registry `:133-137` | source-verified | pass |
| Observation projection | `landEnterpriseAlerts` → `observe-views.ts:2883`; `landEnterpriseStatusView` → `observe.ts:504` | source-verified | pass |
| Aliases | `stringArgAny(fieldId,field_id)` registry `:31`; `enrollmentId/enrollment_id` `:74-78,105-109`; `dutyCode/duty_code` `:110` | source-verified | pass |

## Complete trace
- **Tools/schema**: generated closed input keys per `input-schema-fallbacks.json` (`enroll_land_enterprise`, `honour_land_enterprise_duty`, `terminate_land_enterprise`); status read-only.
- **Availability**: phase + domain gates in `availableToolsForState` (`tools/registry.ts:714-733`), no hidden prerequisite.
- **Engine**: `landEnterpriseStatusView` pure read of `extendedSystems.landEnterprises.enrollments`.
- **Observation/settlement/invariants**: as table; `assertLandEnterpriseState` `state/invariants-extra.ts:1599` checks bounds, ids, days.
