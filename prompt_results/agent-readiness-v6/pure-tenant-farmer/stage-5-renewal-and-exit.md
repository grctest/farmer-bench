# Stage 5 — Renewal and exit

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_lease_status`, `give_lease_notice`, `terminate_lease`, and `request_rent_renegotiation`: day-185 notice semantics, automatic renewal, missed-notice recurrence, terminated possession, and consistent field/parcel release.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`) | `leases`, `M/A/E`, one each; required `leaseId` alternatives |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `leaseId/lease_id`, proposed rent aliases admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | required alternatives via `allOf anyOf` |
| Handler | lease invokes | route to engine functions |
| Engine mutation | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `#leaseRenews`, `#missedNoticeRecurrenceDay`, `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `#renegotiateLeaseRent` | notice records, renewal, field release, rent updates |
| Scheduler / Night caller | Night domain pass | renewal evaluated at notice day |
| Persisted state / invariants | `src/farmbench/engine/state/land-state.ts#LandParcelState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | tenure/field consistency |
| Observation | `get_lease_status` | renewal/termination visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav` | leased land never valued as owned |

## Positive path

`leaseNoticeRequiredDay` publishes day 185; `leaseRenews` honors a timely notice; `renewLeasesOnNoticeDay` releases fields on non-renewal; `renegotiateLeaseRent` updates rent from engine formulas. Termination removes possession consistently.

## Negative / guard path

`UNKNOWN_LEASE`, `VALIDATION_ERROR` for invalid notice/rent, and missed-notice recurrence via `missedNoticeRecurrenceDay`. Repeated termination returns a specific code without double release.

## Findings

No stage-specific finding.
