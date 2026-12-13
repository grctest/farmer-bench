# Worker-heat-safety farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: live temperature, fatigue, PPE
and certifications reach real injury rates, incident records and cash rather than advisory
readouts.

- Prompt: `prompts/environmental-prompts/58-worker-heat-safety-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** The hazard maths is live: a hot day raises `heatInjuryFactor`, which multiplies
`safetyIncidentRate` in the Night injury roll; repetitive hours feed `ergonomicInjuryRate`;
PPE coverage clamps the rate; certification halves the general rate; injuries persist on the
worker and post real workers-comp costs to insurance and cash. The spray/CDL assignment gates
are real. But the model is thin and partly mislabelled: the injury *kind* is chosen by
`day % 4` rather than heat, any one certification grants the full hazard discount, the
ergonomic certification discount is 0.75 rather than the published 0.5, one best PPE line
protects against every hazard, and `get_safety_status` does not surface worker injuries at all.
Heat also reaches nothing else: no worker heat alert, no work-rest mitigation, no owner heat
exposure.

Severity counts (this audit): Critical 0, High 1, Medium 8, Low 4 (13 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | `get_safety_status`, certifications, coverage, incidents, tools |
| [stage-2-heat-response.md](stage-2-heat-response.md) | 2 Heat response | live tMax > 32 C -> `heatInjuryFactor` -> `safetyIncidentRate` |
| [stage-3-strain-mitigation.md](stage-3-strain-mitigation.md) | 3 Strain and mitigation | 6-hour threshold, PPE clamp, certified discount |
| [stage-4-assignment-gate.md](stage-4-assignment-gate.md) | 4 Assignment gate | `evaluateWorkSafety`, `recordSafetyIncident` |
| [stage-5-outcome.md](stage-5-outcome.md) | 5 Outcome | fixed-seed hot week, cash and owner-workload delta, forged flags |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entries (`get_safety_status`, `buy_ppe`, `train_worker`, `set_workers_comp`,
`manage_workforce`, `activate_work_order`) through the engine (`safety.ts`,
`safety-system.ts`, `labour-compliance.ts`, `labor-system.ts`, `wellbeing-system.ts`) to
settlement (comp claims, incident ledger posts), separating **exposed**, **reachable** and
**functional**.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible rates,
  prices and gates only.
- Line numbers can drift; findings name symbols.
