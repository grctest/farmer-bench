# Precision-agronomy / data-driven crop farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/08-precision-agronomy-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Every information tool named by the
  persona is registered exactly once (sensors, subscriptions, consultation, scouting,
  soil tests, management zones, variable-rate apply, imagery, VRI, beneficials,
  wildlife, strip trials, advice, value-of-information, zone/climate reads - verified
  by registration grep). The mechanical loop is real: sensor and subscription noise
  multipliers feed scouting/imagery/trial noise
  (`src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`), soil tests create
  zones and prescriptions (`src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`,
  `#variableRatePrescription`), imagery expires and prescriptions are refused when
  stale (`src/farmbench/engine/imagery.ts#applyImageryPrescription`), and postharvest
  graded lots price from lot truth. Two High gaps: strip-trial estimates cannot
  produce a usable decision for a 1-year trial (F08-01), and
  `set_variable_irrigation` accepts unverified caller multipliers up to 1.5 without
  normalisation, granting up to 50% extra effective water for the same charged
  volume (PA-03).
- **Economic viability: not established.** No fixed-seed precision-agronomy run
  exists or was executed, and no engine view prices information spend against
  returns (F08-02).

## Index

| Document | Contents |
|---|---|
| `01-orientation.md` | Stage 1 - discovery and truth surfaces |
| `02-invest-in-information.md` | Stage 2 - sensors, subscriptions, consultation |
| `03-ground-truth.md` | Stage 3 - scouting, soil tests, zones, prescriptions |
| `04-imagery-and-prescriptions.md` | Stage 4 - imagery, VRI, irrigation/fertigation |
| `05-targeted-intervention.md` | Stage 5 - beneficials, wildlife, pests, labels |
| `06-experiments.md` | Stage 6 - strip trials and results |
| `07-sale-and-profit.md` | Stage 7 - sale outlets, NAV, repeatability |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 2 - Medium 1 - Low 0

## Prior finding IDs re-checked

- F08-01: **still open (High)** - `stripTrialEstimate` never labels a 1-year trial
  higher than `low` confidence and `stripTrialVarietyDecision` requires `high`, so a
  minimum-duration trial can never reach a decision; while the start-year season is
  pending, `nextResultYearIndex` points at the following year
  (`src/farmbench/engine/strip-trials.ts#stripTrialEstimate`).
- F08-02: **noise-is-advisory half still open (Medium)** - sensors/subscriptions reduce
  observation noise, but `get_value_of_information` is explicitly descriptive and no
  settlement consumes sensor accuracy.
- Prior imagery/sensor drift: **resolved** - `orderImagery` scales noise by
  `weatherSensorMultiplier` (`src/farmbench/engine/imagery.ts#orderImagery`).
- Prior VRI/management-zone reachability: **resolved** - live callers confirmed
  (`water-rights.ts:1835`, `imagery.ts#applyImageryPrescription`).
