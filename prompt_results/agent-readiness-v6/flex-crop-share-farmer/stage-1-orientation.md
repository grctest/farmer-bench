# Stage 1: Orientation — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — status, obligations and upcoming levers are observable before deadlines.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Lease tools exposed | `leasesToolEntries` `tools/registry/leases.ts:222`, spread `tools/registry.ts:169`; `landAuctionsToolEntries` `land-auctions.ts:117`, spread `registry.ts:198` | source-verified | pass |
| Status/notice/rent visibility | `get_lease_status` `registry/leases.ts:1413`; `get_upcoming_obligations`, `get_observation` | source-verified | pass |
| Notice/renewal days published | `leaseNoticeRequiredDay()` `engine/leases.ts:15`; `missedNoticeRecurrenceDay` `:52`; constants `lease-engine.ts:268-274` | source-verified | pass |
| Renegotiation requests | `renegotiateLeaseRent` `lease-engine.ts:899` called from `land-auctions.ts:634`; `request_rent_renegotiation` tool | source-verified | pass |

## Complete trace
- **Tools**: domain `leases`, phases M/A/E, `leaseId/lease_id` aliases; generated schemas in `input-schema-fallbacks.json`.
- **Observation**: `buildObservation` (`observe.ts`) + obligation alerts; acreage reports keyed by `acreageReportKey` `programs.ts:714-725` (year/crop/filed acres/filedDay) — cannot bind a lease.
- **Invariants**: `assertStateInvariants` `state/invariants.ts`.
