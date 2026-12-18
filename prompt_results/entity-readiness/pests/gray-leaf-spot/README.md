# gray_leaf_spot — FarmBench individual-entity readiness audit

Entity: the `gray_leaf_spot` disease (**10/30 °C band, 480 degree-days, 12 h
leaf-wetness threshold, 3,000¢/acre control, 0.65 efficacy, 18 % max loss**) on
host crops `corn` / `corn_early`.

Prompt: `prompts/plan-prompt/pest-03-gray-leaf-spot.md` (read in full).
Re-run: current source only; prior report in this folder treated as a historical
lead, not as evidence of current status.

## Persona / persona record (source-declared, not runtime-probed)

| Field | Value |
|---|---|
| Seed | `1` (fixed, declared for this audit; no dispatcher/provider run) |
| Ruleset | `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening on seed 1; a corn/corn_early stand grown under gray-leaf-spot risk |
| Horizon | 365 days (one crop year); 4 phases/day; terminal state at day 365 |
| Evidence class | **source-verified** throughout; no runtime-probed claim; no live provider; no test command |

Runtime behavior was **not re-probed**: the fixed-seed dispatcher probe is not
authorized for this re-run. All findings below are derived from current
file/symbol evidence, not from executing the engine.

## Overall verdict

- **Overall: Partially functional**
- **Technical support:** functionally complete across all 10 implemented stages
  — profile, wetness-driven live infection pressure, advisory/live separation,
  settlement, threshold/treatment, loss/grade, resistance, biological/vertebrate
  factors, observation/alerts and specific failure modes all have live source
  callers. Three Low/Medium caveats remain (alert crop-value call site, no
  disease-targeting beneficial, single-day harvest pressure snapshot) plus the
  documented advisory-only degree-day band.
- **Economic viability: not established** — no fixed-seed 365-day GLS season was
  run, and no GLS-specific careful-vs-control counterfactual exists in the
  committed lens artifact. The source proves the 3,000¢/acre charge and the
  efficacy/loss economics are wired; it does not prove treatment pays for this
  disease on a given seed.

## Stage index (section 3)

One document per stage; every stage carries an evidence matrix and the full
Exposed → Reachable → Executed → Effective → Observable/recoverable →
Settled/durable → Repeatable trace.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and profile | fully functional | [stage-01.md](stage-01.md) |
| 2 | Pressure and infection model | fully functional | [stage-02.md](stage-02.md) |
| 3 | Advisory-only trap | fully functional | [stage-03.md](stage-03.md) |
| 4 | Live settlement path | fully functional | [stage-04.md](stage-04.md) |
| 5 | Economic threshold and treatment | fully functional | [stage-05.md](stage-05.md) |
| 6 | Crop loss and quality | fully functional (with caveat) | [stage-06.md](stage-06.md) |
| 7 | Resistance across seasons | fully functional | [stage-07.md](stage-07.md) |
| 8 | Beneficial and wildlife interaction | partially functional | [stage-08.md](stage-08.md) |
| 9 | Observation and alerts | fully functional (with caveat) | [stage-09.md](stage-09.md) |
| 10 | Failure modes and recovery | fully functional | [stage-10.md](stage-10.md) |
| 11 | Profit, invariants and repeatability | not verifiable (source-only) | [stage-11.md](stage-11.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.gray_leaf_spot` — lines 382–396:
  `kind:'disease'`, `cropIds:['corn','corn_early']`, `baseTempC:10`,
  `upperTempC:30`, `degreeDayThreshold:480`, `leafWetnessThresholdHours:12`,
  `treatmentCostCentsPerAcre:3000`, `treatmentEfficacy:0.65`,
  `maxYieldLossPct:0.18`, `susceptibleStages:['vegetative','flowering','grain_fill']`.
- `src/farmbench/engine/pests.ts#leafWetnessHours` — lines 878–903 (rain
  `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100×humidity×1.5)`).
- `src/farmbench/engine/pests.ts#diseaseInfectionPressure` — lines 970–1003
  (`thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, default wet threshold 12).
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` — lines 1848–1959 —
  the **live** caller that puts leaf wetness and infection pressure into crop state.
- `src/farmbench/engine/agronomy.ts#pestPressureComponents` / `#fieldPestQuality` —
  lines ~900–997 / 1021–1108 — seeded pressure folded into the daily quality product.
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` —
  lines 1189–1213, 1348–1398 — corn/corn_early disease loss graded onto the lot.
- `src/farmbench/engine/pests.ts#pestSettlementEconomics` / `#pestObservationAlerts`
  and `src/farmbench/engine/agronomy.ts#fieldMoaResistance` — live settlement,
  alert and same-mode resistance paths.
