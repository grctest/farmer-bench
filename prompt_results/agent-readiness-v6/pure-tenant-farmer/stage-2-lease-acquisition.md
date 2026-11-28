# Stage 2 — Lease acquisition

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `create_lease`, `lease_pasture`, `bid_on_land_auction` resolve in the leases and land-auctions groups with one entry each; `settleLeaseAuction` is engine-only. | src/farmbench/tools/registry/leases.ts#leasesToolEntries; src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries | source-verified | Pass |
| Reachable | Catalog parcel/auction windows and phase gating apply; a zero-owned-acre state is constructible by selling owned parcels, then leasing. | src/farmbench/tools/registry.ts#availableToolsForState; src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState | source-verified | Pass |
| Executed | Handlers call `createLeaseAgreement`; rent per acre is clamped to the published band; auction bids use engine-computed reserve/bids. | src/farmbench/engine/lease-engine.ts#createLeaseAgreement / #settleLeaseAuction | source-verified | Pass |
| Effective | Agreement carries `structure`, `parcelId`, `leaseId`, two installments and day-185 notice; leased parcels materialize plantable fields. | src/farmbench/engine/lease-engine.ts#leaseTermWindow; src/farmbench/engine/state/land-state.ts#LandParcelState | source-verified | Pass |
| Observable / recoverable | `get_lease_status` discloses agreement terms; rejection codes identify unknown lease, bad structure and below-reserve bids. | src/farmbench/tools/registry/leases.ts#leasesToolEntries | source-verified | Pass |
| Settled / durable | Cash for auction win is posted once through the ledger; invariants validate lease and parcel seams at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | A second lease can be signed through the same tool; persona profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional in current source; no finding touches lease creation or field materialization.

## Findings touching this stage

None in current source.
