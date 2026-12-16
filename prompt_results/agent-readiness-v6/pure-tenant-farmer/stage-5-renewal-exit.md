# Stage 5 - Renewal and exit

Verdict: **Fully functional**.

Goal: day-185 notice semantics, automatic renewal, missed-notice recurrence, terminated possession and consistent field/parcel release.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Notice deadline | `leaseNoticeRequiredDay` (`src/farmbench/engine/lease-shared.ts`) drives the day-185 renewal | source-verified |
| Renewal | `leaseRenews` (`src/farmbench/engine/leases.ts`) and `renewLeasesOnNoticeDay` (`lease-engine.ts`) | source-verified |
| Missed notice | `missedNoticeRecurrenceDay` (`lease-shared.ts`) rolls the deadline forward | source-verified |
| Notice tools | `give_lease_notice` (`src/farmbench/tools/registry/leases.ts:1965`), `terminate_lease` (`:2032`) | source-verified |
| Stale notice guard | term-scoped notices: renewal consumes and clears the entries it acted on; termination clears them | source-verified |
| Renegotiation | `request_rent_renegotiation` entries (orders 108/108.5) -> `renegotiateLeaseRent`; expired requests closed on Night and at decision time | source-verified |
| Release | terminated lease frees the field/parcel assignment; crop-share reservations settle | source-verified |
| Status | `get_lease_status` publishes pending settlements with scheduled id, structure, due day, reserved lot, quantity and quoted landlord cents | source-verified |

## Gate Results

All applicable gates pass: one identity gate for all creators, term-scoped notices, deterministic id derivation.

No findings at this stage.
