# hill_quarter_160 — verification

## Fixed setup

- **Seed:** 42
- **Ruleset:** current ruleset (no overrides)
- **Opening scenario:** "standard diversified farm"
- **Horizon:** 365 days
- **Runtime:** **not re-probed** (no `bun test`, no check chain, no live model
  provider, no dispatcher probe, no `lat` CLI).

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | Every stage trace and finding, with file:line in current `src/farmbench`. |
| committed-artifact | `parcels.json` and `land-auctions/auctions.json` read as committed data. |
| runtime-probed | None. |
| historical | Prompt "Current implementation notes" IDs were not treated as proof; each was re-derived or dropped. |

## What was verified (source)

- `hill_quarter_160` loads once (160 ac, C, no features, 340,000¢/ac)
  (`catalog/parcels.ts:113-160`, `parcels.json:30-38`).
- Purchase total 55,488,000¢ and LTV minimum down payment 11,097,600¢ exceed
  10,000,000¢ opening cash (`parcel-transfers.ts:63-90`, `scenario.ts:83`).
- Financed purchase posts `term_loan` without a `TermLoanState`
  (`leases.ts:860-885`) versus `invariants.ts:1158-1165`.
- Sale removes the parcel but not the debt (`leases.ts:1153-1167`).
- C-soil slope 6% feeds runoff/erosion (`soil.ts:1359-1366,1232-1246,1379-1455`).
- C-soil rent multiplier 0.82 in the auction reserve (`lease-engine.ts:717-724,769-792`).
- Rent reserve vs catalog rent, sale-lot NAV mark, missed-notice renewal,
  drainage/history/zones/observation wiring as in the stage docs.

## What could not be verified

- Runtime success of any path (no probe authorized).
- 365-day profit/loss for the parcel.
- Whether the parcel's purchase is intentionally deferred to a later season
  (the reachability gap is recorded as a finding, not assumed to be intended).
- Live neighbour bid values for seed 42 (deterministic function read, not run).

## Commands / queries used

`rg` is unavailable in this environment (`rg: command not found`); equivalent
searches used `grep -rn` and the editor Grep tool:

```
grep -rn "hill_quarter_160|starting_lease|annualRentCents|parseParcelCatalog" src/farmbench
grep -rn "term_loan|mortgageBalanceCents|termLoans:" src/farmbench
grep -rn "slopePctForField|coverFractionForField|runoffForField|erosionLossKgHaPerYear" src/farmbench
grep -rn "leaseAuctionReserveCentsPerAcre|SOIL_RENT_MULTIPLIER|AUCTION_CAP_RATE|COMMODITY_CYCLE" src/farmbench
grep -rn "drainageNightEffects|installTile|applyTileBlowout|repairTileBlowout" src/farmbench
grep -rn "withFieldHistory|rotationAcceptance|zonedRotationPenaltyFactor" src/farmbench
grep -rn "MAX_OBSERVED_NOTICES|NEAR_TERM_DEADLINE_DAYS|LEASE_NOTICE_DAY" src/farmbench
grep -rn "STARTING_CASH_CENTS|OPERATING_LINE_CENTS" src/farmbench/engine/scenario.ts
```

Direct reads: `lat.md/land-water.md`, `parcels.json`, `land-auctions/auctions.json`,
`land-state.ts`, `parcel-transfers.ts`, `leases.ts`, `lease-engine.ts`,
`scoring.ts`, `scenario.ts`, `catalog/parcels.ts`, `land-auctions.ts`,
`observability.ts`, `tile-drainage.ts`, `soil.ts`, `field-history.ts`,
`field-zones.ts`, `state/invariants.ts`.

## Enhancement pass

Re-derived every finding from current source; runtime still not re-probed.

- HQ-01 confirmed: `leases.ts:860-885,893-905,1153-1167`;
  `invariants.ts:1158-1166`. The dispatcher (`dispatcher.ts:1518-1534`)
  rejects the financed buy, so the post-sale debt case is currently
  unreachable; the blocked purchase is real.
- HQ-02 confirmed: `scenario.ts:83`, `parcel-transfers.ts:17,63-82`,
  `leases.ts:816-859`, `parcels.json:30-38`; 20% of 55,488,000 = 11,097,600 >
  10,000,000.
- HQ-03 corrected: `lease-engine.ts:1391-1495` - a miss renews, sets
  `renewalDay` via `missedNoticeRecurrenceDay` and emits `LEASE_RENEWAL`; a
  timely notice terminates. Rent carries no miss penalty. Medium -> Low.
- HQ-04 confirmed: `land-auctions.ts:509-511,522-530,555-562`;
  `auctions.json:64-75`; `parcels.json:62-72`. Same root cause as
  river-bottom-80 RB-04.
- HQ-05 confirmed: `lease-engine.ts:768-791`, `land-auctions.ts:300-316`,
  `auctions.json:4-15`.
- HQ-06 confirmed: `scoring.ts:252` is not exported.
- HQ-07 confirmed: `leases.ts:1080-1085,1121`; `parcel-transfers.ts:94-136`;
  the purchase basis at `leases.ts:888-892` is not read at sale;
  `tax.ts:1086-1116` / `finance-tax.ts:47-78` use the ledger land credit.
- NEW-01 found: `bidCents` is a total for sale lots and per-acre rent for
  rent lots (`land-auctions.ts:307-330,346-372,453,509`), with the catalog
  `reserve_price_cents` carrying the same split meaning.
- Could not verify: any 365-day profit, live neighbour bids for seed 42, or
  whether the opening purchase is intentionally deferred.
- Queries used this pass: grep tool for `mortgageBalanceCents`, `termLoans`,
  `landBasisKey`, `recordPurchaseBasis`, `postLandSaleGain`, `landSaleGainCents`,
  `bidCents`, `SOIL_QUALITY_CENTS_PER_ACRE`, `leaseRenewsAutomatically`,
  `leaseRenewalTerms`, `renewLeasesOnNoticeDay`, `missedNoticeRecurrenceDay`,
  `leaseAuctionReserveCentsPerAcre`; reads of `parcel-transfers.ts`, `leases.ts`,
  `land-auctions.ts`, `lease-engine.ts`, `tax.ts`, `finance-tax.ts`,
  `invariants.ts`, `scoring.ts`, `parcels.json`, `auctions.json`.
- Evidence-class summary of this pass: source-verified 8 (6 confirmed, 1
  corrected, 1 new); runtime-probed 0; committed-artifact 2 catalogs;
  historical 0.

## Notes

- Docs read: non-test Markdown directly under `lat.md/`, root `README.md` and
  `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests` and `lat.md/.cache` were
  excluded.
- No source, test, catalog, config or `lat.md` file was modified; only files
  under `prompt_results/entity-readiness/land/hill-quarter-160/` were written.
