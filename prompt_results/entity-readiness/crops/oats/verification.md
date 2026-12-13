# Verification - `oats`

## Method

- **Tree:** `/workspace/farmer-bench` at the time of the run.
- **Mode:** source-only. Design docs read per the prompt; every claim re-derived from source. Prior audit folders were not used to establish status.
- **No runtime:** no `bun test`, no full check chain, no dispatcher probe, no live provider. Future-probe context is in the README.
- **Evidence labels:** source-verified, committed-artifact, runtime-probed (none), historical.

## Evidence classes

| Claim | Label |
|---|---|
| Catalog values (4.4/29/1100, 2.5 bu/ac, 32 lb/bu, 90 bu, 400c, 60 lb N, flags) | source-verified / committed-artifact |
| bu/ac conversion (2.5 x 32 x 15,500) | source-verified arithmetic |
| Ky, heat, crusting, N recommendation, storage Night path | source-verified (definition + non-test caller) |
| Whether a seed-1 season actually completes | **not verified** - runtime not permitted |
| Profitability | not established |

## Verified prompt claims

- The 32 lb/bu weight is used for the seed conversion and the lot test weight, not a 56/60 default: confirmed (`BUSHEL_WEIGHT_POUNDS.oats` 32; grain-handling profile).
- The prompt's "no finding specific to oats" is mostly right, but three source-level gaps were found: channel coverage (OA-01), programme document gates (OA-02) and the window advisory (OA-04).
- Cool-season advantage is biological (stand base 4.4 C), not display-only.

## Not established

- No runtime proof that a 365-day oats season completes cleanly.
- No proof that the straw lot sells at the intended price.
- No profitability result.

## Reproduction pointers for an authorized probe

1. Seed `farmbench`, `standard`, 365 days; plant oats Apr 5 and Apr 28; compare calibrated yield factors and coverage.
2. Harvest Jul 10 and Jul 26; compare lot moisture/loss (expect only a warning today).
3. Store at 15% moisture for 10 days and sell; compare grade/cash to a 12% control.
4. Attempt a co-op and a CSA sale of oats; record the refusal.
