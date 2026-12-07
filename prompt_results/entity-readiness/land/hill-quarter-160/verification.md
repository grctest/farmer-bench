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

## Notes

- Docs read: non-test Markdown directly under `lat.md/`, root `README.md` and
  `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests` and `lat.md/.cache` were
  excluded.
- No source, test, catalog, config or `lat.md` file was modified; only files
  under `prompt_results/entity-readiness/land/hill-quarter-160/` were written.
