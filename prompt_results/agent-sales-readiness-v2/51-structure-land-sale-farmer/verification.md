# Verification - structure/land sale

## Fixed setup
- Seed: 42; current ruleset; "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed**.

## What I verified (source-verified)
- `sell_structure` exists and is engine-priced with in-use/lien gates (`tools/registry/structures.ts:122-299`).
- `sell_land` exists, requires owned tenure, blocks a live annual stand explicitly, and posts engine-priced net cash (`tools/registry/leases.ts:993-1190`).
- `parcelCapitalGainCents` and `parcelClosingCostsCents` are called by `sell_land` (`leases.ts:1115-1119`) and closing costs by the auction sale path (`land-auctions.ts:510`).
- Loss sale leaves `land` credited only `min(costBasis, salePrice)` and no loss account entry (`leases.ts:1121-1152`).
- Structures NAV uses `fullResaleValueCents` (`scoring.ts:277-283,584-590`) while sale gross is condition-scaled (`structures.ts:122-129,195`).

## What I could not verify
- Whether `sell_structure`/`sell_land` are available in every phase/state via `availableToolsForState` (only phase and registration traced).
- 365-day cash/NAV reconciliation - **not re-probed**.
- Whether any opening structure has `fullResaleValueCents` stamped (affects whether LS-2 fires on opening assets).

## Queries used
- `grep` for `parcelCapitalGainCents|parcelClosingCostsCents`, `sell_land`, `sell_structure`, `structureNavBasisCents`, `standBlocksLandSale`.
- Reads: `parcel-transfers.ts:70-169`; `tools/registry/leases.ts:205-249,960-1199`; `tools/registry/structures.ts:120-299`; `scoring.ts:255-294,540-779`; `observe-views.ts:1300-1399`.

## Evidence-class summary
- source-verified: LS-1, LS-2, LS-3, LS-4, LS-5.
- committed-artifact: lat `land-water.md`, `tool-plumbing.md` (intent).
- runtime-probed: none.

## Enhancement pass
Re-verified the LS findings against current source (no harness, model provider or lat CLI run; no dispatcher probe authorized).
- Re-verified: `sell_land` (`leases.ts:999-1190`); basis and quote helpers (`parcel-transfers.ts:36-60,84-154`); `sell_structure` (`structures.ts:110-301`); structure valuation (`machinery.ts:521-533`); NAV buckets and haircuts (`scoring.ts:277-299,305-372,559-774,798-846,1268-1297`); financed purchase (`leases.ts:810-959`); auction-sale land path (`land-auctions.ts:509-595`); term-loan invariant (`state/invariants.ts:1158-1166`); auction bounds/invariant (`state/invariants-foundation.ts:637-673`).
- Could not verify: a 365-day cash/NAV reconciliation; whether an opening structure carries a stamped `fullResaleValueCents`; exact catalog values that decide whether the LS-1 loss branch fires. Runtime **not re-probed**.
- Grep/read queries used: `structureWriteDownCents|structureNavBasisCents`; `mortgageBalanceCents`; `recordPurchaseBasis|landBasisKey`; reads of `leases.ts:205-244,810-1199`, `structures.ts:110-329`, `scoring.ts:255-372,600-869,1268-1297`, `parcel-transfers.ts:1-179`, `lender.ts:235-264`, `invariants.ts:1135-1174`.
- Evidence-class summary: source-verified - LS-1, LS-3, LS-4, LS-5, LS-2 (invalidating evidence), NEW-01, NEW-02; committed-artifact - lat `land-water.md`, `tool-plumbing.md`; runtime-probed - none.
- Dispositions: 4 confirmed / 0 corrected / 1 invalidated (LS-2) / 2 new.
