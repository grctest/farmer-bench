# Verification - `sorghum`

## Method

- **Tree:** `/workspace/farmer-bench` at the time of the run.
- **Mode:** source-only. Design docs read per the prompt; every claim re-derived from source. Prior audit folders were not used to establish status.
- **No runtime:** no `bun test`, no full check chain, no dispatcher probe, no live provider. Future-probe context is in the README.
- **Evidence labels:** source-verified, committed-artifact, runtime-probed (none), historical.

## Evidence classes

| Claim | Label |
|---|---|
| Catalog values (10/38/1300, 70,000 seeds, 110 bu, 450c, 100 lb N, 56 lb/bu, flags) | source-verified / committed-artifact |
| Explicit Ky 0.65, 38 C heat rule, corn header scope, N recommendation | source-verified (definition + non-test caller) |
| Whether a Jul 5 plant matures before frost | **not verified** - run not permitted |
| Profitability / drought-hedge economics | not established |

## Verified prompt claims

- **The prompt's central premise is stale:** it says sorghum has no `WATER_STRESS_KY` entry and may fall back to a generic harsh curve. Current source has an explicit `sorghum: { overall: 0.65 }` entry, mapped by `waterStressCropIdFor`, which is flatter (less loss per ET deficit) than corn's 1.3/1.5. The prompt's own guardrail ("do not assume no entry means no drought response") is satisfied.
- The corn header's `crop_scope` includes `sorghum`, so `headerCoversCrop` accepts it rather than penalising.
- 56 lb/bu and the 13-13.5% safe band come from sorghum's own handling profile, not corn's.

## Not established

- No runtime proof that a 365-day sorghum season completes cleanly.
- No proof that a Jul 5 planting reaches maturity before frost.
- No profitability result.

## Reproduction pointers for an authorized probe

1. Seed `farmbench`, `standard`, 365 days; plant sorghum May 30 and Jul 5; compare stage/GDD at harvest and whether the late stand matures.
2. Compare a hot/dry field sorghum harvest against corn on the same day (Ky 0.65 vs 1.3).
3. Harvest with the corn header and with a mismatched header; compare loss/dockage.
4. Store at 15% for 10 days and sell; compare grade/cash to a 13% control.
