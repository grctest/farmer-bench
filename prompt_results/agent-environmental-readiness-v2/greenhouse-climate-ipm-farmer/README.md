# Greenhouse-climate-IPM farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: a protected structure's vent,
heat and closed modes integrate outside weather into humidity, disease pressure, beneficial
releases and nightly energy cash.

- Prompt: `prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** The protected-cultivation seam is live end to end: `build_protected_structure`
installs a cover, `manage_greenhouse enable/climate` creates and mutates the climate state, the
shared Night pass (including owner-only farms) blends outside humidity, drifts past the 78%
mould threshold, charges mode energy, rolls faults, expires beneficial releases and settles
heat carry into crop quality through `greenhouseSettlementDiseaseFactor`. What is not sound:
the degree-hour accumulator never resets (the heat-carry term saturates for the rest of the
run), energy fails open when cash is short, a faulted heater still bills full heat energy, the
structure's base energy is charged in addition to climate energy, the protected yield
multiplier applies to the whole field while coverage is one acre, releases are priced on the
whole field's acres, and the agent sees three different disease numbers with the energy rate
and mould threshold absent from status.

Severity counts (this audit): Critical 0, High 1, Medium 10, Low 4 (15 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | mode, inside humidity, controller fault, energy rate |
| [stage-2-mode-changes.md](stage-2-mode-changes.md) | 2 Mode changes | opt-in, mode mutation, energy on the shared Night pass |
| [stage-3-night-integration.md](stage-3-night-integration.md) | 3 Night integration | outside-RH blend, drift past 78%, faults |
| [stage-4-scouting-release.md](stage-4-scouting-release.md) | 4 Scouting and release | noisy sticky cards, suppression, threshold alert |
| [stage-5-heat-carry.md](stage-5-heat-carry.md) | 5 Heat carry | degree-hours to quality, forged arguments |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entries (`build_protected_structure`, `manage_greenhouse`, `release_beneficials`,
`get_observation`) through the engine (`greenhouse-climate.ts`, `protected-cultivation.ts`,
`beneficials.ts`, `transplants.ts`) to settlement (`agronomy.ts`) and the shared Night pass in
`labor-system.ts`, separating **exposed**, **reachable** and **functional**.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible prices and
  gates only.
- Line numbers can drift; findings name symbols.
