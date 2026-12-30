# Stage 10 — Observation and alerts

## Scope

Whether `get_field_status`, `get_land_auctions`, `buildObservation`, notice/deadline limits, lease-notice alerts and `zoneBriefingAlerts` tell the agent the CRP capability, its next enabling tool and its deadlines.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Field read | Partial | `get_field_status` publishes `programEligible` when the catalog parcel has `program_eligible`, plus soil class, trafficability, drainage, crop, water/ET, weeds and erosion fields. It has no `crpEnrolled`/conservation-use field and no `enroll_crp` opportunity (CRP-06). | source-verified |
| Auction read | Pass | `get_land_auctions` publishes soil class, parcel features, `programEligible`, reserve and neighbour count for the sale lot. It does not suppress a held lot (CRP-10). | source-verified |
| Program read | Pass with description drift | `get_programs` exposes FSA eligibility via `fsaEligibilityForState` → `fsaEligibility`, ARC/PLC data and the CRP contract/payment terms after enrollment; `get_fsa_payment` uses the same live eligibility path. A CRP rental deadline is emitted only when `crp:` already exists. Its CRP deadline points to `get_programs` itself (CRP-11). | source-verified |
| Observation fan-in | Pass | `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) fans in lease, finance, soil, weather, program and zone alerts. `MAX_OBSERVED_NOTICES = 100` caps the wall and `NEAR_TERM_DEADLINE_DAYS = 3` governs the near-term deadline slice. | source-verified |
| Lease notices | Pass | `observe-alerts.ts` emits a `lease_notice` deadline naming `give_lease_notice`, and a `lease_renewal` deadline naming `get_lease_status`. These are live readers of the lease record. | source-verified |
| Zone alerts | Pass | `zoneBriefingAlerts` is included in the alert fan-in (`observe-views.ts:7597`), carrying cause chains and the next enabling tool. | source-verified |
| Deadlines | Partial | Lease and enrolled-CRP rental deadlines are projected; an eligible-unenrolled parcel has no enrollment opportunity or acreage deadline in the main observation. The displayed CRP payment day is 275 while the live money posting occurs on day 200 (CRP-02). | source-verified |
| Rejection / recovery hints | Pass | Read refusals (unknown field, paging, unknown auction) use specific codes; mutating handlers name an enabling tool such as `file_acreage_report`, `enroll_crp`, `install_tile`, `repair_tile`, `request_rent_renegotiation` and `give_lease_notice`. | source-verified |
| Hidden-state check | Partial | The feature itself is discoverable from the catalog/read, and enrollment status is discoverable from `get_programs` / raw state, but not from the field read. The CRP payment timing is not truthful on the advertised path. | source-verified |

## Outcome

**Partially functional.** The alert framework and most deadlines are live, but the CRP capability of `crp_ready_strip_35` is not disclosed with the conservation-use status and enrollment action from the primary field read, and the advertised payment date disagrees with the live posting day.

## Findings referenced

CRP-02, CRP-06, CRP-10, CRP-11.
