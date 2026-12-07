# river_bottom_80 — verification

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

- `river_bottom_80` loads once (80 ac, A, `flood_risk`, 520,000¢/ac)
  (`catalog/parcels.ts:113-160`, `parcels.json:19-27`).
- `flood_risk` consumers are setback distance and display only
  (`scenario.ts:458`, `water-rights.ts:1419`, `observability.ts:567-572`,
  `land-auctions.ts:190-197`).
- Cash-purchase impossibility: 42,432,000¢ total vs 10,000,000¢ cash; LTV floor
  down payment 8,486,400¢ (`parcel-transfers.ts:63-90`, `leases.ts:816-848`).
- Financed purchase posts `term_loan` without a `TermLoanState`
  (`leases.ts:860-885`) and the invariant compares them
  (`invariants.ts:1158-1165`).
- Sale removes the parcel but not the debt (`leases.ts:1153-1167`).
- Rent reserve ≈ 17,805¢/ac vs catalog 28,000 (`lease-engine.ts:769-792`,
  `auctions.json`).
- Sale-lot reserve vs NAV market value (`land-auctions.ts:520-560`,
  `parcels.json:63-71`).
- Drainage, history, zones, observation bounds as in the stage docs.

## What could not be verified

- Runtime success of any path (no probe authorized).
- 365-day profit/loss for the parcel.
- Whether `flood_risk` is intended to be advisory-only (no caller found; the
  absence is recorded as a finding, not assumed to be a design intent).
- Live neighbour bid values for seed 42 (deterministic function read, not run).

## Commands / queries used

`rg` is unavailable in this environment (`rg: command not found`); equivalent
searches used `grep -rn` and the editor Grep tool:

```
grep -rn "flood_risk|parcelFeatures|\.features" src/farmbench
grep -rn "term_loan|mortgageBalanceCents|termLoans:" src/farmbench
grep -rn "leaseAuctionReserveCentsPerAcre|settleLeaseAuction|AUCTION_CAP_RATE|SOIL_RENT_MULTIPLIER" src/farmbench
grep -rn "drainageNightEffects|installTile|applyTileBlowout|repairTileBlowout" src/farmbench
grep -rn "withFieldHistory|rotationAcceptance|plantingRotationQuality" src/farmbench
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
  under `prompt_results/entity-readiness/land/river-bottom-80/` were written.
