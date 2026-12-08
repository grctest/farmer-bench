# home_place_40 — verification

## Fixed setup

- **Seed:** 42
- **Ruleset:** current ruleset (no overrides)
- **Opening scenario:** "standard diversified farm"
- **Horizon:** 365 days
- **Runtime:** **not re-probed**. No `bun test`, no check chain, no live model
  provider, no dispatcher probe (not authorized), no `lat` CLI.

## Evidence-class summary

| Class | Count / use |
| --- | --- |
| source-verified | All stage traces and findings; cited file:line in current `src/farmbench`. |
| committed-artifact | Catalog JSON (`parcels.json`, `land-auctions/auctions.json`) is committed data, read directly. |
| runtime-probed | None. |
| historical | Prior audit IDs mentioned in the prompt's "Current implementation notes" were not treated as proof; each was re-derived or dropped. |

## What was verified (source)

- `parseParcelCatalog` loads `home_place_40` once; starting lease has rent
  (`catalog/parcels.ts:113-160`).
- `LandParcelState` shape and tenure union (`state/land-state.ts:14-25`).
- Starting lease creation and the 0.12 rent factor
  (`scenario.ts:95,536-586`).
- Buy/sell handlers, closing costs, LTV floor, term-loan posting, sale basis
  and net cash (`tools/registry/leases.ts:738-1190`,
  `engine/parcel-transfers.ts`).
- Ledger term-loan invariant (`state/invariants.ts:1158-1165`) and NAV debt /
  land / mortgage treatment (`scoring.ts:618-622,1223-1233,1274-1305`).
- Soil quality NAV and its private constant (`scoring.ts:252,400-421`).
- Trafficability, history and zone authorities (`soil.ts`, `field-history.ts`,
  `field-zones.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`).
- Drainage install/Night/blowout/repair wiring (`tile-drainage.ts`,
  `automation.ts:284-310,502`, `agronomy-field-weather.ts:97,191`,
  `tools/registry/infrastructure.ts:881-1006`).
- Auction reserve/bid/settlement and catalog exposure
  (`lease-engine.ts:734-950`, `land-auctions.ts:96-600`).
- Observation bounds (`observe-views.ts:26-29,3472,3533-3537`).

## What could not be verified

- Any runtime success of a dispatcher path (no probe authorized).
- 365-day profit or loss for the parcel (needs a run).
- Whether `shed`/`hopper` are intended to be materialized elsewhere (no caller
  found; recorded as a finding, not assumed).
- Exact neighbour bids in a live seed (deterministic function read, not run).

## Commands / queries used

`rg` was **not installed** in this environment (`rg: command not found`), so
equivalent searches used `grep -rn` and the editor Grep tool:

```
grep -rn "home_place_40|starting_lease|annualRentCents|parseParcelCatalog|purchasePriceCentsPerAcre" src/farmbench
grep -rn "term_loan" src/farmbench
grep -rn "mortgageBalanceCents" src/farmbench
grep -rn "\.features|flood_risk|home_yard|hopper|shed" src/farmbench
grep -rn "drainageNightEffects|installTile|repairTileBlowout|applyTileBlowout" src/farmbench
grep -rn "withFieldHistory|rotationAcceptance|plantingRotationQuality" src/farmbench
grep -rn "MAX_OBSERVED_NOTICES|NEAR_TERM_DEADLINE_DAYS|LEASE_NOTICE_DAY" src/farmbench
grep -rn "termLoans:" src/farmbench
```

Direct reads: `lat.md/land-water.md`, `parcels.json`, `land-state.ts`,
`parcel-transfers.ts`, `leases.ts` (buy/sell/lease ranges), `lease-engine.ts`
(reserve/renewal ranges), `scoring.ts` (NAV ranges), `scenario.ts`,
`catalog/parcels.ts`, `land-auctions.ts`, `observability.ts`, `tile-drainage.ts`,
`soil.ts`, `field-history.ts`, `field-zones.ts`, `state/invariants.ts`.

## Notes

- Docs read per the prompt: non-test Markdown directly under `lat.md/` (focus
  `land-water.md`, plus the implementation-map files), root `README.md` and
  `CHANGELOG.md`. `plans/`, `deferred/` and `lat.md/tests` were not used to
  establish current status.
- No source, test, catalog, config or `lat.md` file was modified. Only files
  under `prompt_results/entity-readiness/land/home-place-40/` were written.

## Enhancement pass

Re-verified against current source under the same fixed setup (seed 42,
current ruleset, "standard diversified farm", 365 days); runtime not
re-probed.

- **Re-verified (source-verified):** HP-01 at `leases.ts:875-883,904,
  1122-1167` + `invariants.ts:1158-1164`; HP-03 at `scenario.ts:95,561-577` +
  `lease-engine.ts:256-262`; HP-05 at `leases.ts:175-186,792-810` +
  `land-auctions.ts:307-309,346,522-530,552-563`; HP-06 at `scoring.ts:252,
  419-421,865`; HP-07 at `leases.ts:888-892,1103-1121` +
  `parcel-transfers.ts:94-105` (recorded basis written but never read).
- **Corrected:** HP-02 (the opening scenario already mounts `machine_shed` and
  `grain_bin_hopper` structures at `scenario.ts:119-168,780-782`; re-graded
  High -> Medium); HP-04 (`lease-engine.ts:1462-1468` terminates on a timely
  notice; only a miss auto-renews, without penalty terms); HP-05 (sale-lot
  component re-graded to Critical, matching RB-04 in river-bottom-80).
- **New:** NEW-01 - rent-lot reserve fallback `openingBid / acres` =
  650¢/ac for `home_place_40` (`land-auctions.ts:93-115,298-309`) vs catalog
  `rent_cents_per_acre` 28,000 (`auctions.json`) and starting rent 22,500
  (`parcels.json:14`).
- **Not re-verified:** any runtime behaviour; exact neighbour bid draws; a
  365-day profit/loss run.

Queries used in this pass: `grep mortgageBalanceCents`, `grep term_loan`,
`grep landBasisKey`, `grep recordPurchaseBasis`, `grep parcelFeatures`,
`grep flood_risk|floodRisk`, `grep SOIL_QUALITY_CENTS_PER_ACRE`, plus direct
reads of `leases.ts`, `land-auctions.ts`, `parcel-transfers.ts`, `scoring.ts`,
`scenario.ts`, `invariants.ts`, `lease-engine.ts`, `observability.ts`,
`field-state.ts`, `water-rights.ts`, `parcels.json` and `auctions.json`.

Evidence-class summary: source-verified for all dispositions above;
committed-artifact for catalog rows and auction bands; runtime-probed none;
historical only the prior report text retained in place.
