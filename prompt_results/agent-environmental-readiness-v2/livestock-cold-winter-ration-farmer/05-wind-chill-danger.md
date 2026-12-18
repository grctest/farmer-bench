# Stage 5 - Wind-chill danger

## What works (source-verified)

- `src/farmbench/engine/livestock-depth.ts#coldStressIndex(tempC, windMps)` is
  the standard NWS metric wind-chill formula (calm returns the rounded air
  temperature, calm threshold 1.34 m/s), and `#stressIsDangerous(index,
  'cold')` compares it with `COLD_DANGER_WINDCHILL_C` (-12 C)
  (livestock-depth.ts:254-306).
- The Night tick computes wind chill from the day's regime-aware `tMinC` and
  `windMs`, adds a health/mortality penalty above the danger band, and cuts it
  by shelter (`src/farmbench/engine/livestock-tick.ts`:228-252). It emits a
  `COLD_STRESS_DANGER` notice naming the wind chill and the shelter response
  (livestock-tick.ts:295-307); the notice resolves to `manage_livestock`
  through the enabling-tool table (`src/farmbench/engine/observe-alerts.ts`:
  4470).
- The numeric index is now published to the agent: `thermal.windChillC` /
  `coldDanger` / `coldThreshold` in `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts`:596-613) and `windChillC` /
  `coldDanger` on the herd card
  (`src/farmbench/engine/observe-views.ts`:4160-4171).
- The warning and the loss share one basis: the same `coldStressIndex` value
  gates the notice and the added penalty.

## Gaps for an agent

- **The forecast carries no wind-chill or cold-danger band**, and the public
  forecast is regime-blind (N10); the agent must combine tMin and wind itself
  from a forecast that may be 2 C warm in a cool regime.
- **Shelter relief is applied twice to the wind-chill leg**: once as
  `windCut` when the added penalty is computed (livestock-tick.ts:238-243) and
  again inside `mitigateThermalLoad` on the whole cold leg
  (`src/farmbench/engine/livestock-ration.ts`:1092-1097) (Low, N16).
- **The readout and the tick disagree about unassigned shelter**: cold-wet
  risk is reported with an implicit `open` shelter for a herd with no
  `shelterKind`, while the tick skips the assessment unless a shelter is set
  or the herd has newborns (Medium, N7).

## Verdict

**Functional**: dangerous wind chill really adds a health/mortality penalty,
is published numerically, and is reduced by shelter. The remaining issues are
calibration and read/settlement parity, not reachability.
