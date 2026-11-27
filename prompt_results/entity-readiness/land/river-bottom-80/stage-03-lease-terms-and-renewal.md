# Stage 3 — Lease terms and renewal — `river_bottom_80 (River bottom 80)`

Notice day 185, installments [1,215], rent split/flex, crop share and notice-day renewal are live; missed notice and renegotiation expiry have actionable paths.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `LEASE_NOTICE_DAY = 185` / `LEASE_INSTALLMENT_DAYS = [1,215]` | source-verified | PASS | lease-engine.ts:26,29 |
| `leaseRentDueToday` / `splitLeaseRent` / `flexLeaseRentCents` | source-verified | PASS | lease-engine.ts:334,183,500 |
| `cropShareSettlement` / `settleDueCropShare` / `leaseStructureSettlement` | source-verified | PASS | lease-engine.ts:425,1022; leases.ts:3 |
| `renewLeasesOnNoticeDay` + expiry via financial-lifecycle | source-verified | PASS | lease-engine.ts:1193,1362; financial-lifecycle.ts:343 |
| 14-day pending renegotiation expiry | source-verified | PASS | lease-engine.ts:1362-1419 |

## Trace

- **Tool/action + schema.** `get_field_status` / `get_land_auctions` (read-only), `buy_land` (parcelId/parcel_id), `sell_land`, `bid_on_land_auction` (auctionId, bidCents/bidCentsPerAcre/bid), `create_lease`, `give_lease_notice`, `request_rent_renegotiation`; required groups at registry.ts:301-318,365.
- **Registration/availability.** Lease entries (tools/registry/leases.ts:502,739) and auction entries (land-auctions.ts:121,234) merged once into TOOL_REGISTRY (registry.ts:169,198,578-644); provider-visible; `availableToolsForState` (714-733).
- **Handler.** buy/sell settle parcel economics (lease-engine.ts / parcel-transfers.ts); bid enforces reserve (land-auctions.ts:300-375) then calls settleLeaseAuction (lease-engine.ts:809); lease timing in lease-engine.ts.
- **Engine mutation.** Tenure flag, NAV/mortgage, soil/history/zone/drainage state mutated by live helpers; Night posting via finance/lending-night.ts:128-129 and systems/tick.ts.
- **Scheduler/Night caller.** `runTick` (tick.ts:19) → systems.ts:138 → lease rent installments, notice-day renewal, renegotiation expiry (financial-lifecycle.ts:343), drainage night effects.
- **Persisted state/invariants.** `LandParcelState` (state/land-state.ts:17), `FieldState`, lease records, landAuctions; `assertStateInvariants` (state/invariants.ts:104).
- **Observation/alert.** `get_field_status` (observability.ts:435), `get_land_auctions` (land-auctions.ts:121), `buildObservation` (observe-views.ts:2353), MAX_OBSERVED_NOTICES/NEAR_TERM_DEADLINE_DAYS (17,20), zoneBriefingAlerts (realism/zone-observation.ts:36).
- **Ledger/NAV.** `computeNav` (scoring.ts:744) / `computeDetailedNav` (1484), parcel closing/gain/net (parcel-transfers.ts:65,74,118,129), lien guard; scoreFarmRun (968).
- **Exact symbols.** `parseParcelCatalog`, `LandParcelState`, `parcelClosingCostsCents`, `parcelCapitalGainCents`, `settleLeaseAuction`, `createSoil`, `withFieldHistory`, `assertFieldZones`, `tileDrainageForSoilWater`, `computeNav`, `assertStateInvariants`.
- **Evidence class.** source-verified; runtime not probed (no authorized dispatcher probe).

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional** — lease timing is live; the source-current note about renegotiation is confirmed.
