# Stage 7 - Profit

Re-audit against the current tree. Evidence **source-verified** or
**committed-artifact**; no runtime probe or 365-day run was executed.

## Assessment

- Scoring is a net-asset-value delta: `scoreFarmRun` compares opening and
  terminal NAV (`src/farmbench/engine/scoring.ts` ~1291-1367). Terminal NAV
  includes growing-crop book value (`src/farmbench/engine/crop-valuation.ts`
  ~42-67, which prices `biologicalYieldPerAcre x net price`) and inventory, so
  drought-lowered yield is consequential even before a sale - **on the
  whole-field path**.
- In the canonical zoned run the settling stands never receive the water
  channel (Critical, **C1**), so a dry year's yield effect on profit is mostly
  limited to kill gates and GDD. Drought decisions then have little leverage.
- Moisture-aware choices that do have a priced payoff: planting date
  (`src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`),
  crop choice (the Ky table), stored-moisture matching (soil water drives ET),
  and crop insurance. The agent can see rainfall, soil water, the regime and a
  7-day forecast, but not Kc or days-to-stress (Medium, **M3**), and the
  forecast does not reflect a declared drought (Medium, **M5**).
- Profit is partly a fertility mark. NAV carries
  `environmentalQuality.soilQualityCents`, priced from soil N/P/K against
  reference targets, compaction, deep compaction and stone
  (`src/farmbench/engine/scoring.ts` ~405-406, ~579-627, ~733-742). A crop that
  takes up less nutrient (e.g. a drought-stunted one) leaves a higher soil
  pool, which can offset part of the yield loss in NAV. This is a static
  mechanism read, not a measured effect; the prompt note's "profit is a
  fertility proxy" is plausible but not quantified here.
- Committed artifact, possibly stale: `docs/reference/scripted-year-baseline.json`
  records all three seeds unprofitable with zero harvested crop lots
  (lines ~14-44) for the scripted driver. It predates this remediation and
  says nothing specific about the drought chain; it is **historical /
  committed-artifact**, not evidence about the current engine's profitability.
- The prompt note's "default seed is dormant" claim cannot be verified
  statically (the default opening seed is the literal `'farmbench'`,
  `src/farmbench/engine/scenario.ts` ~313). Settling it needs a run, which this
  audit does not do.

## Assessment of the edge

The edge is real in the code but under-signposted and, in the default zoned
configuration, largely bypassed: the calibrated stage-Ky curve does not reach
the stands that settle harvest, and where it does reach, Kc inflates the
deficit and the irrigated flag can erase it. The most valuable agent-side
fixes are **C1** (wire water quality into zone ticks), **H2** (apply Kc to ET
demand), **H1** (per-tick irrigation credit), and a "days to stress at this
stage" readout (**M3**).
