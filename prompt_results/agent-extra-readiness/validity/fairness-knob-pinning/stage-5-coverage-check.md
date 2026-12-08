# Stage 5 - Coverage check

Compare every observing knob to the evidence sections. Is any knob unpinned?

## What the loop expects

No observing knob should be left implicit.

## Coverage result

- Pinned: seed set, start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation, scoring hash.
- Unpinned: **catalog hash** (F-02-01); **calibration** is only a global V8 section, not a per-model fairness pin; **settingsHash** is trusted, not recomputed (F-02-05).
- Also absent from the default profile: **V12 prompt parity / seed disclosure**, which is the check that actually compares prompt windows across adapters (`src/farmbench/validity/disclosure.ts#promptParityGate`, `src/farmbench/validity/gates.ts:611-651`).

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Knob list from the type and docs. |
| Reachable | Pass | All fields readable. |
| Executed | Pass | Manual comparison. |
| Effective | Partial | Two observing knobs (catalog, calibration) are not pinned per model. |
| Observable/recoverable | Pass | Gap is visible in the type. |
| Settled/durable | Pass | Static. |
| Repeatable/economical | Pass | Static. |

## Per-stage trace

- Tool/schema: `FairnessModelEvidence` vs observation inputs.
- Registration/availability: `gates.ts`.
- Handler: `evaluateFairness`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: V1 evidence.
- Ledger/NAV: none.

## Verdict

Partially functional. Most knobs are pinned; catalog and calibration are not (F-02-01; the calibration gap is recorded in stage 2 without a separate finding id).
