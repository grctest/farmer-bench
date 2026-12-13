# Verification - `winter_wheat`

## Method

- **Tree:** `/workspace/farmer-bench` at the time of the run.
- **Mode:** source-only. Design docs read per the prompt; every claim re-derived from source. Prior audit folders were not used to establish status.
- **No runtime:** no `bun test`, no full check chain, no dispatcher probe, no live provider. Future-probe context is in the README.
- **Evidence labels:** source-verified, committed-artifact, runtime-probed (none), historical.

## Evidence classes

| Claim | Label |
|---|---|
| Catalog values (0/25/1650, 1.35M seeds, year_offset 1, 80 bu, 600c, 90 lb N, flags) | source-verified / committed-artifact |
| Vernalization gate, photoperiod, Ky, Fusarium timing, sprout/DON | source-verified (definition + non-test caller) |
| Harvest window ordinal defect | source-verified arithmetic (run days: Jul 5 = 127, Jul 20 = 142; year-1 absolute 492-507) |
| Whether a 730-day run actually completes | **not verified** - runtime not permitted |
| Profitability | not established |

## Verified prompt claims

- `vernalization = TRUE` is unique to winter wheat, and `stageForStandGdd` holds the stand at `vegetative` until 600 chill hours: confirmed (the prompt's WW-03 "resolved").
- Storage-sensitivity mirror, mulch bonus and grain-handling profile resolve correctly for winter wheat: confirmed.
- Harvest `year_offset: 1` and the 730-day requirement: confirmed; the prompt's WW-01 remains open and is reported as WW-01/WW-03 here.

## New / corrected findings versus prior history

- The window arithmetic bug (WW-03) is a fresh source-level finding: the year-offset branch compares an absolute day against an un-offset window end.
- The zoned path now settles most of the harvest surface (via `settleZonedHarvest`), so older "zoned bypasses settlement" claims are not carried; the residual zoned gap is window enforcement (WW-04).

## Not established

- No runtime proof that the stand grows correctly across the boundary for a full year.
- No proof that the straw lot sells at the intended price (product exists; sale not re-probed).
- No profitability result.

## Reproduction pointers for an authorized probe

1. Seed `farmbench`, `standard`, 730-day horizon; plant winter wheat Sep 10 year 0.
2. Confirm the stand persists to year 1 and flowering occurs only after 600 chill hours (compare a warm-autumn counterfactual).
3. Harvest Jul 10 year 1 whole-field (expect WW-03 to refuse today) and zoned (expect a lot).
4. Store at 20% moisture for 10 days and compare grade/cash to a dried control.
