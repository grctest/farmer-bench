# Findings and fixes: pure tenant farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## T-01 (Medium, source-verified)

- **File/symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`scoring.ts:1240-1263`) and `#outstandingObligationsCents` (`scoring.ts:1274-1304`).
- **Why:** flex and crop-share installments are explicitly skipped (`scoring.ts:1243-1249`), and the scheduled-item loop adds only `contractor_booking` (`scoring.ts:1287-1295`). A pending `crop_share_settlement` (kind included in the payable wall at `obligations-night.ts:56`) is therefore a visible payable but not a NAV liability. Tenant NAV is overstated until the Night settlement posts.
- **Exact fix:** in `contractedLeaseRentCents`, for flex/crop-share agreements add the unpaid scheduled settlement amounts (`state.scheduled` items of `CROP_SHARE_KIND` whose `productId === agreement.leaseId`), or add `CROP_SHARE_KIND` to the scheduled loop in `outstandingObligationsCents` and remove the double-count risk by excluding it from the payable-only set. Keep one owner for the amount.
- **Positive regression:** lease a flex parcel, schedule `settle_crop_share`, assert NAV drops by the scheduled payable before the Night settlement; after settlement NAV moves by the actual posted rent exactly once.
- **Negative regression:** a fixed lease must not be counted twice (installment liability plus scheduled); a settled crop-share item must not remain in NAV.

## T-02 (Medium, source-verified)

- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`obligations-night.ts:111-121`) with `src/farmbench/tools/registry/leases.ts#settle_crop_share` (`leases.ts:1581`, `leases.ts:1714`).
- **Why:** for crop-share the scheduled `amountCents` is gross `revenueCents`, while the landlord debit is only the 50% share (`lease-engine.ts:1340-1344`); for flex it is the base annual rent, while the settlement is `max(landlordCents, annualRent)` (`lease-engine.ts:1223-1226`). The payable wall therefore overstates crop-share rent and can understate flex rent.
- **Exact fix:** persist the engine-computed payable (`cropShareSettlementCents(...).landlordCents` at scheduling time, or recompute from the persisted `cropshare_<id>_*` fund entries) and have `upcomingObligationItems` read that value rather than `item.amountCents`.
- **Positive regression:** schedule a crop-share settlement and assert the payable wall equals 50% of realized revenue; schedule a flex settlement with revenue above trigger and assert the wall equals the flex settlement.
- **Negative regression:** the payable wall must not show a value larger than the eventual ledger rent debit for the same scheduled item.

## T-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:52-57`).
- **Why:** the prompt's "still open F20-01" note says `crop_share_settlement` is omitted from the payable wall, but current source includes `CROP_SHARE_KIND` (which equals `CROP_SHARE_SETTLEMENT_KIND`, `lease-engine.ts:1097`). The finding **does not reproduce**.
- **Exact fix:** none in code; mark F20-01 resolved and keep the regression that a scheduled crop-share item appears in `upcomingObligationItems`.
- **Positive regression:** scheduled crop-share item appears in the payable wall.
- **Negative regression:** no duplicate wall entry for the same scheduled id.

## T-04 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is partly stale.
- **Exact fix:** update the prompt/implementation map to the current `lat.md/` files (e.g. `agent-memory.md`, `tool-catalog.md`, `tool-plumbing.md`), or restore the named docs.
- **Positive regression:** every doc named in the prompt resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.
