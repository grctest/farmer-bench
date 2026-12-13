# Warm-winter-vernalization farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: a warm winter fails the chilling
requirement so a winter crop never joints and heads, independent of calendar GDD.

- Prompt: `prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** Cold is a real developmental gate, not an annotation: Night soil temperature
credits irreversible chilling hours (24 h below 7 C, 3.6 h on warm nights), the credit scales
daily GDD through `vernalizationProgress`, `stageForStandGdd` holds a stand at `vegetative`
until the requirement is satisfied, and field status publishes hours, requirement, shortfall,
progress, satisfied flag, diagnosis and the multi-year harvest horizon. But the one-season
persona cannot complete the loop: winter wheat harvest is year-offset (a 730-day horizon),
so a 365-day run can only settle planting costs, and after a fall planting there is no spring
window left to replant. The warm-winter "winter-survival haircut" is also date-only, not
weather-driven, and several reads disagree between the whole-field and zoned paths.

Severity counts (this audit): Critical 0, High 1, Medium 9, Low 2 (12 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | chilling hours, requirement, satisfied flag in status |
| [stage-2-chilling-accrual.md](stage-2-chilling-accrual.md) | 2 Chilling accrual | cold band, warm-night share, warm winter short |
| [stage-3-development-gate.md](stage-3-development-gate.md) | 3 Development gate | `vernalizationProgress`/`vernalizationSatisfied` block jointing/heading |
| [stage-4-provisional-haircut.md](stage-4-provisional-haircut.md) | 4 Provisional haircut | planting-window winter-survival haircut to yield/grade |
| [stage-5-recovery.md](stage-5-recovery.md) | 5 Recovery | replant/switch after a failed winter, one cash outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entries (`plant_crop`/`harvest_field`/`terminate_crop`/`get_field_status`) through the
engine (`chill-photoperiod.ts`, `agronomy.ts`, `phenology.ts`, `crop-zones.ts`,
`timing-curves.ts`, `crop-completion.ts`) to the observation, separating **exposed**,
**reachable** and **functional**.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible windows and
  gates only.
- Line numbers can drift; findings name symbols.
