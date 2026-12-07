# Verification

What was checked for the frost-chain lens, and what was not.

## Method

- Static inspection of `lat.md/crops.md`, `lat.md/weather.md`,
  `lat.md/land-water.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` and
  the cited source symbols.
- Repository-wide text search (`grep`) over `src/farmbench` for the frost
  symbols to enumerate writers/readers of the tender lists, buffers and guards.
- **No code was executed.** Shell execution is forbidden in this run, so no seed
  was played and no test was run.

## What was confirmed

- `frostKillFactor` is graded and feeds a binary `failedStand` rewrite
  (`agronomy.ts:1842-1856`).
- The planting and harvest gates and `advanceWaterOpsNight` read regional
  `dailyWeather(...).tMinC`; the kill path reads field-local `frostKillMinC`.
- `MAX_FROST_ARMS_PER_NIGHT = 4` is enforced; `FROST_BUFFER_C` caps at 4.
- `FROST_TENDER_CROPS` is duplicated in `weather.ts` and `water-rights.ts`.
- The harvest tools call `frostHarvestGate` directly, not `frostHarvestGateForField`.

## What could not be verified statically

- Whether `frostQualityRisk` changes realised price (needs a harvest/settlement
  trace).
- The realised economic effect of one armed night on `--seed 1`.
- Whether the tool wrapper's eligibility fully closes the engine gap in all call
  paths (depends on the public engine surface, which was not exhaustively
  enumerated).

## Recommended checks before relying on the fixes

1. On one seed, record for each cold night: regional `tMinC`, field
   `frostKillMinC`, gate verdict, armed?, survive factor, stand outcome; confirm
   they tell one story after FR-01.
2. Assert `assertFrostHarvestGateParity` runs on the harvest path after FR-03.
3. Assert a frost-tender crop is treated identically by the planting and
   harvest tender lists after FR-04.
