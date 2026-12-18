# `white_mould` — FarmBench individual-entity readiness audit

Entity: the `white_mould` disease (soybean host; 5/28 °C band, 380 degree-days,
16 h leaf wetness, 2,800¢/acre control, 0.55 efficacy, 0.22 max loss).
Prompt: `prompts/plan-prompt/pest-04-white-mould.md`.
Method: **source-verified audit of the current codebase only**. No tests, check
chain, live provider, or fixed-seed dispatcher probe were run (operator forbids
tests and no probe authorization was given).

## Persona / evidence configuration

- Seed: `1` (declared **fixed** for this audit; no runtime draws re-executed).
- Ruleset: `realism_v1`; opening: canonical `standard`; horizon: 365 days / 4 phases.
- Evidence classes used below: **source-verified** (current file/symbol read),
  **committed-artifact** (published doc/manifest as dated evidence), **historical**
  (prior report in this folder, treated only as a lead). **runtime-probed** is never
  claimed.
- Prior `README.md`, `stages.md`, `findings-and-fixes.md`, `verification.md` in this
  folder were read as historical leads only. This run re-derives all findings from source.

## Overall verdict

- **Overall: Partially functional**
- **Technical support:** the profile, the wetness/canopy infection model, the
  profile-authoritative selection, the Night-charged 2,800¢/acre treatment, the
  graduated harvest loss, the live resistance compounding and the scouting/status
  surface are all present and reachable. Two source-level divergences remain:
  harvest treatment relief is a hard-coded 0.3 pressure cut rather than the
  published 0.55 efficacy (WM-01), and the live threshold alert publishes a flat
  crop-value proxy because its only production caller omits the catalog (WM-02).
- **Economic viability: not established.** No fixed-seed 365-day treated-vs-untreated
  season was re-probed; source arithmetic proves the mechanics are load-bearing but
  cannot prove a profitable white-mould path on any seed.

## Stage index (section 3)

Each stage has its own document with a gate table, an evidence matrix and the full
registration → handler → engine → scheduler/Night → observation → ledger → invariant trace.

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Identity and profile | Fully functional | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | Fully functional | [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) |
| 3 | Advisory-only separation | Fully functional | [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md) |
| 4 | Live settlement path | Partially functional | [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) |
| 5 | Economic threshold and treatment | Fully functional | [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) |
| 6 | Crop loss and quality | Partially functional | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | Fully functional | [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | Fully functional | [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | Fully functional | [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) |
| 11 | Profit, invariants and repeatability | Not verifiable | [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Resolved since prior audit (do not re-report as open)

The following were stale premises in the prior report / prompt notes and are
confirmed resolved in current source; they are **not** listed as open findings:

- *"All pest helpers are advisory-only"* — false now. `pestSettlementEconomics`
  reaches the harvested lot (`crop-completion-harvest.ts:1389`), `pestObservationAlerts`
  publishes in the observation tail (`observe-views.ts:5077`), and
  `agronomy.ts#fieldMoaResistance` compounds resistance through
  `resistanceFactorAfterSpray` (`agronomy.ts:669,720`). The projection
  `projectResistanceTrajectory` itself remains advisory/tests-only.
- *V-04 (flat alert crop value)* — the helper `pestObservationAlerts` now accepts a
  catalog and derives value through `pestCropValueCentsPerAcre`; settlement reuses the
  same authority at `crop-completion-harvest.ts:1396`. **Residual, distinct gap WM-02:**
  the only production call site (`observe-views.ts:5077`) still passes no catalog, so
  the *published* alert uses the flat fallback. This is a call-site gap, not a
  re-opening of the resolved helper/authority.
- *V-05 (profile loss factor at settlement)* — `pestSettledValueFactor` applies the
  profile loss factor for **weed/insect** profiles; for diseases (including
  `white_mould`) the live settlement authority is `diseaseSeverityYieldFactor` with
  the profile's `maxYieldLossPct` (`crop-completion-harvest.ts:1209`). `MIN_SUPPRESSION`
  is the shared beneficial-suppression floor (`beneficials.ts:63`). The disease branch
  is live; WM-01 concerns the *treatment-efficacy* term only.

## Source anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.white_mould` (397–411): soybean,
  5/28 °C, 380 DD, 16 h wetness, 2,800¢/ac, 0.55, 0.22, `flowering`/`grain_fill`.
- `src/farmbench/engine/pests.ts#diseaseInfectionPressure` (970–1003),
  `#leafWetnessHours` (878–903), `#pestDegreeDaysForDay` (850–872).
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (1848–1958) and
  `#sprayControlRecently` (1962+).
- `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (776–840, caller 2213),
  `#fieldPestQuality` (1021–1108), `#fieldMoaResistance` (623–732).
- `src/farmbench/engine/crop-completion-harvest.ts` soybean disease branch (1189–1213),
  `settledValueFactor` (1367–1379), `pestEconomics` (1389–1398, stamped 1580),
  `#sclerotiniaHarvestSettlement` (290–352; soybean excluded at 305).
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (1785–1806).
- `src/farmbench/tools/registry/field-work.ts#spray_field` (370–464), `#scout_field` (699+),
  `#release_beneficials` (1724).
- `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (116–288).
- `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (2134–2218),
  `#pestProfileDisclosure` (2040–2049).
- `src/farmbench/engine/tick.ts#runTick` (83–120),
  `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291),
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (127).
