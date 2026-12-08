# Verification - land auction

## Fixed setup
- Seed: 42; current ruleset; "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed**.

## What I verified (source-verified)
- `landAuctionsToolEntries` exposes `get_land_auctions`, `bid_on_land_auction`, `request_rent_renegotiation`, `decide_rent_renegotiation` (`land-auctions.ts:119,236,602,708`), registered at `registry.ts:202`.
- `leaseAuctionReserveCentsPerAcre` formula uses cap rate, soil multiplier and clamped commodity cycle (`lease-engine.ts:769-791`); it is the gate for rent/renewal only (`land-auctions.ts:307-309`).
- `neighbourAuctionBids` is deterministic from state and consumed by `settleLeaseAuction` (`lease-engine.ts:820-869,887-952`).
- Clearing mutates parcel/field/lease and posts cash on a sale win (`land-auctions.ts:431-595`).
- Price aliases ignored and echoed (`land-auctions.ts:317-321`).
- Below-reserve refusal is explicit and leaves parcel/cash untouched except the audit stamp (`land-auctions.ts:338-362`).

## What I could not verify
- Whether `bid_on_land_auction` is available in every phase/state via `availableToolsForState` (only phase/registration traced).
- Neighbour `kind` distribution in the opening catalog - if neighbours are not `farm`, no bids are generated. Not confirmed from catalog.
- A 365-day clearing outcome - **not re-probed**.

## Queries used
- `grep` for `leaseAuctionReserveCentsPerAcre|neighbourAuctionBids|settleLeaseAuction`, `landAuctionsToolEntries|get_land_auctions`, `parcelCapitalGainCents|parcelClosingCostsCents`.
- Reads: `tools/registry/land-auctions.ts` (full), `lease-engine.ts:750-959`, `observe-views.ts:960-1037`.

## Evidence-class summary
- source-verified: LA-1..LA-5.
- committed-artifact: lat `land-water.md:21` (docs say `bid_on_land_auction` replaces the internal helper).
- runtime-probed: none.

## Enhancement pass
Re-verified the LA findings against current source (no harness, model provider or lat CLI run; no dispatcher probe authorized).
- Re-verified: `landAuctionsToolEntries` (full file `land-auctions.ts`); `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction` (`lease-engine.ts:740-952`); observation slices (`observe-views.ts:978-1038`, `observe-views-slices.ts:36`); catalog-only lot merge (`land-auctions.ts:129-210`) versus state writers (`financial-lifecycle.ts:364-381`).
- Could not verify: neighbour `kind` distribution in the opening catalog; a 365-day clearing outcome; dispatch availability per state. Runtime **not re-probed**.
- Grep/read queries used: `landAuctions:`; `landAuctions` in `runner/` and `scenario.ts`; reads of `land-auctions.ts` (full), `lease-engine.ts:740-969`, `observe-views.ts:970-1049`, `observe-views-slices.ts`, `financial-lifecycle.ts:355-384`.
- Evidence-class summary: source-verified - LA-1, LA-2, LA-3, LA-4, LA-5, NEW-01, NEW-02; committed-artifact - lat `land-water.md`; runtime-probed - none.
- Dispositions: 4 confirmed / 1 corrected (LA-2) / 0 invalidated / 2 new.
