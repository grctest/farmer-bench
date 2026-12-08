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

## Enhancement pass

Re-verified against current `src/farmbench` with read/grep only (no bash, no runtime):

- Queries: grep `FROST_TENDER_CROPS|FROST_GUARD_BUFFER_C|frostHarvestGateForField|frostHarvestGate\(`, `frostProtectionOutcome|protectedCropFor|MAX_FROST_ARMS_PER_NIGHT|armFrostProtection`, `frostBufferC|frostQualityRisk`, `from './weather.ts'`, `from './water-rights.ts'`; reads of `water-operations.ts:315-480`, `water-rights.ts:1190-1259,1298-1348`, `weather.ts:40-69`, `protected-cultivation.ts:85-124`, `agronomy-field-weather.ts:135-164`, `registry-work-order-planting.ts:115-151`, `registry-work-order-harvest.ts:510-549,865-894`, `registry-work-orders.ts:670-694`, `tools/registry/water-operations.ts:115-149`, `crop-completion-harvest.ts:1180-1266`.
- Re-verified: FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-08; FR-06 invalidated (frost quality risk multiplies `settledValueFactor`, hence lot price).
- Could not be re-verified dynamically: realised price effect of one armed night (needs a harvest/settlement run); runtime not re-probed (fixed setup if mentioned: seed 42, current ruleset, "standard diversified farm", 365 days - the report's seed 1 was not re-run).
- Evidence classes: all enhancement-pass claims are source-verified with file:line; none are runtime-probed.
- Stage documents edited: none (no stage claim was demonstrably wrong).
