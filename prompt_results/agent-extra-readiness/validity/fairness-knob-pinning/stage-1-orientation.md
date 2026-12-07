# Stage 1 - Orientation

Does the agent see which knobs alter what a model observes and which evidence pins them?

## What the loop expects

From `lat.md/design-decisions.md#Evidence over claims` and `lat.md/validity.md`: fairness is proven by pinned evidence, and the V1 record pins every knob the model can see.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `FairnessModelEvidence` is a published interface (`src/farmbench/validity/gates.ts:44-64`); docs enumerate the knobs (`lat.md/design-decisions.md:63`). |
| Reachable | Pass | Exported from the validity module. |
| Executed | Pass | Read in this audit. |
| Effective | Pass | The doc names start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation. |
| Observable/recoverable | Pass | V1 evidence text lists the shared fields (`gates.ts:737-742`). |
| Settled/durable | Pass | Static contract. |
| Repeatable/economical | Pass | No runtime. |

## Per-stage trace

- Tool/schema: `ValidityEvidence.v1` / `FairnessModelEvidence`.
- Registration/availability: `gates.ts`, re-exported through the validity barrel.
- Handler: `evaluateFairness` (`gates.ts:653`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: V1 evidence string.
- Ledger/NAV: not applicable.

## Verdict

Fully functional. The docs and the type agree on the five knobs and the hash set (with the catalog caveat in stage 2).
