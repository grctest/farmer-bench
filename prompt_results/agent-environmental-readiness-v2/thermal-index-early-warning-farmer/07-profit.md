# Stage 7 - Profit

Does a fixed-seed 365-day year reward early response and punish ignored
warnings, or are the indices cosmetic no-ops?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- Cold danger adds health penalty and mortality in the tick
  (`livestock-tick.ts:241-258`), and heat above 32 C cuts intake, production
  and raises mortality (`261-289`). Both settle through the herd tick's
  health/mortality path.
- THI drives a conception penalty (`livestock-breeding.ts:353-359`), which
  reaches gestation loss.
- Shelter, microclimate and ventilation are paid mutations with real effects
  (`livestock-husbandry.ts:224-250`, `registry-livestock-husbandry.ts:1173-1210`).

## What is cosmetic or mispriced

1. **The published THI heat threshold is dead.** `HEAT_DANGER_THI` = 80 is
   never used at runtime (no `'heat'` caller), so the "THI early warning" is
   really a 32 C dry-bulb warning plus a separate conception formula
   (`livestock-depth.ts:254-305`).
2. **The warning and the loss use different magnitudes.** The THI readout does
   not predict the intake loss the tick applies (stage 2).
3. **The thermal counterfactual is an unlabelled herd-state proxy.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `thermal-index-early-warning-farmer` through `herdLens` with `HEALTHY` vs
   `WEAK` patches (`1087-1093`) and no `proxy: true`, so it claims a thermal
   seam it does not test (the `proxyLens` marker exists at `1540-1543`).
4. **The reference year is unprofitable** (README), so there is no profit
   baseline to compare a responded herd against.

## Verdict

The indices are live and the responses are consequential, but the "THI" warning
itself is not the live authority, the delivery crashes at year end for
broilers, and no committed run proves early response pays. The loop is
functional, not yet a validated early-warning system.

## Fixes

- Use or remove `HEAT_DANGER_THI` and align the warning with the loss.
- Fix the broiler year-end crash.
- Mark the lens `proxy: true` (or implement a real response toggle) and add a
  fixed-seed paired run asserting the signed NAV difference.
