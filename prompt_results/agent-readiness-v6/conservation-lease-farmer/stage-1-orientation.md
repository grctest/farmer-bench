# Stage 1 - Orientation

Goal: verify valid kinds, payment bands, restrictions, duty dates, active
enrollments and clawback previews are discoverable, and whether status
returns full alerts and terms or only counts.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_land_enterprise_status`, phase `*`, operations domain (`src/farmbench/tools/registry/land-enterprises.ts:123-139`) |
| Reachable | Pass | Read-only, always available |
| Executed | Pass | Returns `landEnterpriseStatusView(state)` (`:136`) |
| Effective | Pass | Publishes enrollments, alerts, bands, validKinds, clawbackPreviews and enrolled acres (`land-enterprises.ts:652-679`) |
| Observable/recoverable | Pass | Duty alerts carry `enablingTool: honour_land_enterprise_duty` (`:596-599`) |
| Settled/durable | N/A | Read-only |
| Repeatable/economical | N/A | Read-only |

## Trace

- Tool/schema: `get_land_enterprise_status`, no args (`land-enterprises.ts:123-139`).
- Handler/view: `landEnterpriseStatusView` (`engine/land-enterprises.ts:652`).
- Fields: `enrollments`, `alerts`, `bands`, `validKinds`,
  `clawbackPreviews`, `enrolledAcresByField`.
- Observation: also merged into `buildObservation` (`observe.ts:547`, `:631`).
- Source symbols: `#landEnterpriseStatusView`, `#publishedLandEnterpriseBands`,
  `#landEnterpriseAlerts`.
- Evidence class: source-verified.

## Notes

- Status returns full alerts and terms, not only counts. This is better than
  the minimum the prompt asks about.
