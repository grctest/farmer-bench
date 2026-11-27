# Stage 2 — Lease acquisition

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`create_lease`, `lease_pasture`, or `bid_on_land_auction`: catalog parcel/auction windows, fixed/flex/crop-share/grazing structures, rent pricing, field materialization, tenure, and lease IDs. `settleLeaseAuction` is an engine helper, not a public tool.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | `leases`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | required alternatives for `parcelId`, `acres`/`rate`, `auctionId`/`bid` |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives via `allOf anyOf` |
| Handler | lease/auction invokes | call `createLeaseAgreement`/auction bid engine |
| Engine mutation | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#LEASE_TERM_LENGTH_DAYS`, `#LEASE_TERM_START_DAY`, `#LEASE_TERM_END_DAY`, `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` | term days 1–365, lease records, field materialization |
| Scheduler / Night caller | `src/farmbench/engine/lease-engine.ts#leaseRentDueToday` | installments due at Night |
| Persisted state / invariants | `src/farmbench/engine/state/land-state.ts#LandParcelState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | unique lease/field ids |
| Observation | `get_lease_status`/`get_land_auctions` | ids and windows visible |
| Ledger / NAV / scoring | `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `#cropShareFiftyFiftyCents`, `#grazingLeaseCents`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | rent formulas engine-derived; leased land not owned NAV |

## Positive path

`createLeaseAgreement` accepts the published structures and assigns a term covering days 1–365. `lease_pasture` uses `grazingLeaseCents`; flex/crop-share rent formulas are engine helpers. Leased parcels materialize plantable fields with unique ids, so acquisition reaches production.

## Negative / guard path

Invalid parcel, unsupported structure, out-of-window auction, or insufficient cash returns specific codes without creating a lease. `settleLeaseAuction` remains a non-public helper.

## Findings

No stage-specific finding.
