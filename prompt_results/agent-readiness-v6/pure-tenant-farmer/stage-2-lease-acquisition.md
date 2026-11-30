# Stage 2 — Lease acquisition

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`create_lease`, `lease_pasture`, `bid_on_land_auction`; catalog parcel/auction windows, fixed/flex/crop-share/grazing structures, rent pricing, field materialization, tenure and lease IDs. `settleLeaseAuction` is an engine helper, not a public tool.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Lease/auction tools registered once with exact names and required alternatives. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `land-auctions.ts#landAuctionsToolEntries` | source-verified | Pass |
| Reachable | Catalog parcel/auction window and cash gates; `leaseId`/`lease_id` alternatives validated. | `registry/leases.ts` handler; `engine/lease-engine.ts#createLeaseAgreement` | source-verified | Pass |
| Executed | Handler creates agreement and materializes plantable fields with unique ids. | `lease-engine.ts#createLeaseAgreement`; `state/land-state.ts#LandParcelState` | source-verified | Pass |
| Effective | Structure (fixed/flex/crop_share/grazing) and term arithmetic persisted; rent obligations scheduled. | `lease-engine.ts#LEASE_TERM_LENGTH_DAYS` / `#LEASE_TERM_START_DAY` / `#LEASE_TERM_END_DAY`; `lease-shared.ts#leaseInstallments` | source-verified | Pass |
| Observable / recoverable | Invalid parcel/structure/window returns typed rejection. | `leases.ts` handler | source-verified | Pass |
| Settled / durable | Agreement and field ids unique; invariants validated after mutation. | `state/invariants.ts#assertStateInvariants`; `state/land-state.ts` | source-verified | Pass |
| Repeatable / economical | Second lease structurally available; rent economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `create_lease`, `lease_pasture`, `bid_on_land_auction`.
- **Registration / availability predicate:** catalog window, cash, lease-id alternative.
- **Handler:** agreement creation, field materialization, rent scheduling.
- **Engine mutation:** leases state and fields persisted.
- **Scheduler / Night caller:** `leaseRentNight`/`settleDueCropShare` post later.
- **Persisted state / invariants:** unique ids; term bounds checked.
- **Observation / alert:** lease status with next enabling tool.
- **Ledger / NAV / settlement:** capital/rent posting; leased land not valued as owned.

## Positive path

Lease a catalog parcel; assert plantable fields with unique ids, correct tenure and scheduled rent.

## Negative / guard path

Lease an unavailable parcel or malformed structure; assert typed rejection with no field created.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
