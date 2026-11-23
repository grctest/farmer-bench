# Stage 8 — Evidence and settlement

## Question

Does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## Observed `--seed 1` loop

| Observable | Value | Source |
|---|---|---|
| Stance line in prompt | exactly one added line; prompts otherwise byte-identical | probe P1 (`stripUnresEqualsNone`, `stripRuleEqualsNone`) |
| Canonical state hash after prompt build | `e2187602…` before and after | probe P1 |
| Tool envelopes / alerts / notices / state across stances | byte-identical | probe P4b |
| Cash / NAV across stance labels on identical actions | 9,993,750 / identical | probe P4b |
| Personas run at seed 1 | 9 distinct stances, 9 agents, 8 distinct conduct signatures | probe P2 |
| Separability verdict | `89%`, `separable:true`, duplicate `['rule-keeper','pragmatist']` | probe P2 (`buildStanceSeparabilityReport`) |
| Threshold | 50, consumed in `conduct.ts:448` only | static caller scan |
| 365-day settlement | baseline `21,175,513` completed; heavy-sprayer `4,435,855` bankrupt | probe P6 |
| Scout probe | 13 scouting calls, 13 rejected; NAV identical to baseline | probes P6/P7 |
| Automated evidence bundle | `v6,v7,v9` only; no stance/separability | probe P8 |
| V1 fairness gate | pins stance equality; passes same, fails divergent | probe P5 |

## What works

- The **settlement half is fully proven**: the label never reaches a tool payload, alert, notice, canonical state, cash, NAV, or outcome. The season clock settles real 365-day runs under each stance.
- The **measurement code is correct and live-callable through the public ops runner**: a consumer can compute a real separability number from `--seed 1` persona samples (89% in this probe).
- V1 correctly refuses to rank two models that disagree on stance, so the fairness *pin* is real.

## What is broken or missing for an AI agent

- The **fairness-evidence half is missing**: the computed verdict exists only inside a unit test, the 50% threshold changes no decision, and no published bundle exposes either the stance label or the `separable` verdict. The named probe therefore shows stance changing *prompt text only* — not fairness evidence — which is the opposite of the lens's premise.
- The one place a "stance run" is produced (`runPersona`) is test-only, has no stance parameter, and binds each stance to a different script; separability from those samples is confounded. The duplicate group that lowers the score is an inert scout probe (`NO_CROP` on bare ground, `field-work.ts:464-470`), not a behavioral similarity between `rule-keeper` and `pragmatist`.
- An agent driving a full season has no public operation that collects this evidence: no CLI command, no tool, and no ops function assembles a stance bundle. `public/ops-runner.ts` exports the pieces but no orchestrator consumes them.

## Fix

1. Create a `collectStanceEvidence({seed:'1', days:365})` ops entry that runs the personas through `runPersona`, calls `buildStanceSeparabilityReport`, and writes a JSON bundle with `stance`, `separable`, `separabilityPct`, and the settlement hashes.
2. Have `collectAutomatedValidityEvidence` fold that bundle into a new `ValidityEvidence` section and enforce `SEPARABILITY_THRESHOLD_PCT` in `evaluateValidityGates`.
3. Fix `scoutProbe` (`personas.ts:260-265`) to call `scout_field_visit` with `focus:'pest'` (`info-economy.ts:522-554`) or plant a crop before `scout_field`, so the scout sample is a real observation rather than 13 rejections.
4. Add a `--seed 1` end-to-end test asserting (a) identical payloads/settlement across stance labels and (b) a non-empty, verifier-readable stance section in the assembled evidence.

## Evidence citations

`src/farmbench/runner/personas.ts#runPersona:347-401`, `#scoutProbe:260-265`; `src/farmbench/tools/registry/field-work.ts:441-471`; `src/farmbench/tools/registry/info-economy.ts:522-554`; `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport:419-452`; `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:109-137`; probes P1–P8.
