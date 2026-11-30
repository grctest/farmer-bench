# Stage 5 — Renewal and exit

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`; day-185 notice semantics, automatic renewal, missed-notice recurrence, terminated possession, field/parcel release.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Four lease tools registered once with notice/terminate/renegotiate actions. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | source-verified | Pass |
| Reachable | Lease presence and notice window gates. | `engine/leases.ts#leaseNoticeRequiredDay` / `#leaseRenews` / `#missedNoticeRecurrenceDay` | source-verified | Pass |
| Executed | Handlers record notice/termination and update lease state. | `lease-engine.ts#renewLeasesOnNoticeDay` / `#renegotiateLeaseRent` | source-verified | Pass |
| Effective | Renewal and rent updates mutate persisted agreements; termination releases possession. | `lease-engine.ts`; `state/land-state.ts#LandParcelState` | source-verified | Pass |
| Observable / recoverable | Lease status exposes notice deadlines and next enabling tools. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Agreements persist across year boundary; field release consistent. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second lease cycle structurally available; rent economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four named tools.
- **Registration / availability predicate:** lease present; notice window.
- **Handler:** notice/termination/renegotiation records.
- **Engine mutation:** lease agreement and field possession persisted.
- **Scheduler / Night caller:** `renewLeasesOnNoticeDay` in Night lending pass.
- **Persisted state / invariants:** field/parcel release checked.
- **Observation / alert:** notice deadline alerts.
- **Ledger / NAV / settlement:** updated rent terms affect future postings.

## Positive path

Give notice by day 185 and confirm renewal/termination semantics with field release.

## Negative / guard path

Miss notice and assert recurrence per `missedNoticeRecurrenceDay`; terminate twice and assert typed rejection.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
