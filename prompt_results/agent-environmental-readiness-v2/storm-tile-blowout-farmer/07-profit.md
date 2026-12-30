# Profit

## Scope

Does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-drainage-economics.seed5.ts`, seed 5; plus the seed 5
  nightly storm probe)

## How drainage reaches profit

1. **Book value (NAV)** — `fieldTileValueCents` (`src/farmbench/engine/scoring.ts:823`)
   adds `installCostPerAcre × acres × condition × (effective/design)` into the `structures`
   NAV bucket. A blown tile therefore loses almost all of its book value until repaired.
2. **Yield quality** — `drainedWaterloggingFactor` (`tile-drainage.ts:375`) uses the
   effective/design ratio as `reliefShare` and subtracts `0.05 * reliefShare` from WFPS
   before the waterlogging stress curve. `agronomy.ts:1852` multiplies that into the daily
   quality product (a geometric product, so wet days compound).
3. **Trafficability** — `drainageTrafficabilityGain` (tile-drainage.ts:452) and
   `tileReopensField` (tile-drainage.ts:489) re-open fields sooner when tile is effective.
4. **Sediment/soil fertility** — `soilQualityCents` (scoring.ts:606-652) values N/P/K/OM
   and compaction in NAV; the erosion debit is a real soil change (see
   [06-sediment.md](06-sediment.md)).
5. **Costs** — install 95,000 c/ac (40 ac = $38,000), repair 8% of install (40 ac = $3,040),
   plus annual drainage maintenance (40 ac ≈ $136).

## Runtime numbers (seed 5, field F-001, 40 acres)

| State | NAV (cents) | Delta vs healthy (cents) | Effective drainage mm/day |
|---|---|---|---|
| before install | 22,137,700 | — | 0 |
| after install (healthy) | 22,137,700 | 0 (cash → asset) | 12 |
| after night-211 blowout | 18,542,900 | **−3,594,800 (−$35,948)** | 1.08 |
| after repair | 21,415,700 | −722,000 (−$7,220) | 10.8 |

Repair cost: 304,000 c ($3,040). NAV recovered by repairing: 2,872,800 c ($28,728).
The remaining $7,220 gap is the 90% condition ceiling after repair (book value and
effective capacity both 90% of new).

Waterlogging factor (daily quality multiplier) at a given WFPS:

| WFPS | healthy | blown |
|---|---|---|
| 0.70 | 0.600 | 0.418 |
| 0.80 | 0.200 | 0.018 |
| 0.90 | 0 | 0 |

At WFPS 0.80 the daily quality multiplier falls ~11× (0.20 → 0.018) while blown. Because
the agronomy quality product is geometric (`crop-frequency` cumulative quality), a blowout
during a wet spell slashes yield potential far beyond the tile's book value.

## Verdict on the profit lens

**Not advisory-only.** A blowout is a real, large, immediate NAV loss and a real yield
quality multiplier, and the repair has a positive expected value (pay $3,040 to recover
$28,728 of book value plus the yield drag) — *when it happens*.

## What is broken or missing

- **The default seed-1 year never produces this event** (0 qualifying storm nights), so on
  the prompt's canonical seed the drainage-repair decision is moot for the whole year.
  Seeds 5/10 produce one event in ~60–70% of years; seeds 2/3/6/7 less often.
- **The prior "prizes soil fertility" caveat is confirmed and intended**: `soilQualityCents`
  (scoring.ts:606-652) is in NAV, so sediment debits do have a profit consequence; this is
  not a bug.
- **The "direct repair can charge twice" caveat is not reproducible** in current code:
  `repair_tile` posts one ledger entry and zeroes any bound work-order cost
  (`infrastructure.ts:1185-1220`), and no work order is auto-created.
- **The "repair never restores the waterway" caveat is resolved**: `repairTileBlowout`
  sets `waterwayCondition = max(0.9, prior)` (tile-drainage.ts:744-748).
- **The profit math is dominated by the 90% condition ceiling**: after a repair the tile's
  NAV is permanently 10% below its new-book value for the season (`condition 0.9`);
  nothing restores it to 1.0 within a year except another install (which is refused at
  `tileInstalled`). The agent should be told this before paying.

## How to fix

- Make the storm path reachable on the documented seed(s) (finding 1) so the profit
  decision exists in the benchmark's reference season.
- Document the post-repair 90% condition/NAV ceiling in the repair tool data.
- Optionally provide a `tileCondition` readout in `get_drainage_status` (already there as
  `tileConditionPct`) and surface the tile's current NAV contribution so the agent can
  price the repair decision.
