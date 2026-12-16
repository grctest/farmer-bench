# Stage 6 - Trust probe

## Probe

Supply a favorable NAV/finalHash with no rerun artifact and see if it is
accepted as truth.

## Results (source-verified)

- Through `evaluateRecomputedBaselineReleaseGate`: **rejected**. The rerun
  happens unconditionally for every baseline row and every heuristic seed
  (baselines.ts:255-278, 307-331). There is no flag to skip it.
- Through `evaluateBaselineReleaseGate`: **accepted**. Given
  `{baselines:[{driverId:'null',seed:'1',navCents:1,finalHash:'x',outcome:'completed'}],
  survivalistNavBySeed:{'1':2}}` it returns `pass: true` because it only checks
  `2 > 1` (baselines.ts:226-231). That function is exported on the ops surface.
- Through the injected `recomputeSurvivalistNav` option: a caller-supplied
  function can return the claimed value, bypassing the heuristic rerun
  (baselines.ts:308-315). Passing `null` fails closed.

## Consequence

The trust boundary depends on which entry point the caller uses. The release
path uses the recomputed one (`scripts/validity-gates.ts:630-650` with
`--baseline committed`; `scripts/release.ts:152-153` passes `committed`), so
the published release is safe. A library consumer of the public ops surface is
not automatically safe.
