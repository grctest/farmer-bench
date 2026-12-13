# Stage 7 - Observation and alerts (`crp`)

What the observation surfaces disclose about CRP eligibility, enrolled acres,
deadlines and the next enabling tool. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| `get_programs` CRP entry | only when a `crp:` parcel exists; lists parcels, term, payment month/day, cap, one deadline, `enablingTool: enroll_crp` | `src/farmbench/tools/registry/observe.ts:1371-1403` | source-verified |
| Enrolled acres | not reported directly (only parcel ids) | `observe.ts:1381-1400` | source-verified |
| Per-parcel annual payment | not reported | `observe.ts:1381-1400` | source-verified |
| Eligibility before enrolment | not reported by `get_programs`; `apply_grant` CRP redirect reports only held eligible parcels (none at opening) | `registry/programs.ts:517-541` | source-verified |
| Eligibility discovery path | `get_land_auctions` exposes `programEligible: true` for `crp_ready_strip_35` | `registry/land-auctions.ts:243-255` | source-verified |
| CRP deadline alert | `crp:rental` due day 275 with `enablingTool: enroll_crp`, only after enrolment | `observe-alerts.ts:935-937` | source-verified |
| `buildObservation` CRP slice | none; `programHints` maps every `crp:` key to `enroll_crp` | `observe-views.ts:1252-1261` | source-verified |
| `get_upcoming_obligations` CRP | not listed as a named deadline (FSA deadlines only) | `registry/finance.ts:258-266` | source-verified |
| Unenroll path | `unenroll_crp` exists but is not named by any CRP readout | `leases.ts:2277` | source-verified |

## Trace

`get_programs` is the only rich CRP readout and it appears only after enrolment.
It exposes the enrolled parcel ids, the published contract term, the payment
month and day, the annual cap and an enabling tool. It does not show enrolled
acres, the per-parcel annual payment, or which held parcels are eligible; and
its rental deadline points back at `get_programs` while its top-level enabling
tool is `enroll_crp`, which is not what an already-enrolled agent needs.

Before enrolment the agent has two discovery paths: `apply_grant` with
`program_id: crp` (returns held eligible parcels, empty until the parcel is
bought) and `get_land_auctions` (shows `programEligible` on the auction lot).
Neither states the annual rental or the term consequences of unenrolling.

`buildObservation` carries no CRP-specific slice; `programHints` lists the raw
application key with `enroll_crp`, even after enrollment. The alert feed adds a
CRP rental deadline only once enrolled.

## Gate classification

- **Observable: partial** - post-enrolment deadlines only; no eligibility,
  acres or payment amount; misleading enabling tools.
- **Recoverable: partial** - `unenroll_crp` exists but is undisclosed.
