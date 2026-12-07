# Stage 6 - Boolean-only probe

Try mismatched NAV/profit/lot figures paired with a consistent `profitable` boolean. Does the check pass or fail?

## What the loop expects

If only `profitable` were compared, a consistent boolean would mask wrong numbers. If numeric fields are compared, it must fail.

## Probe reasoning (source arithmetic, no runtime probe)

- `check-reference-year.ts:195-202` compares `recorded['profitable']` to the recomputed boolean.
- `check-reference-year.ts:211-228` additionally compares `openingNavCents`, `terminalNavCents`, `profitCents` and `harvestedCropLots` to recomputed values, pushing a problem on any mismatch.
- Therefore a crafted artifact with matching `profitable` but mismatched NAV/profit/lots yields at least one problem, and `problems.length > 0` causes `process.exit(1)` (`374-381`).

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Artifact is a plain JSON file. |
| Reachable | Pass | Check reads it (`115`). |
| Executed | Pass | Reasoned from source; no runtime probe authorized. |
| Effective | Pass | Numeric comparisons exist, so the probe fails the check. |
| Observable/recoverable | Pass | Drift messages name the field and seed. |
| Settled/durable | Pass | Read-only check. |
| Repeatable/economical | Pass | The `--seeds 1` partial mode bounds cost. |

## Per-stage trace

- Tool/schema: committed artifact JSON.
- Registration/availability: `docs/reference/scripted-year-baseline.json`.
- Handler: `check-reference-year.ts`.
- Engine mutation: none.
- Scheduler/Night caller: recompute path only.
- Persisted state/invariants: none.
- Observation/alert: `field drift for seed N`.
- Ledger/NAV: compared exactly.

## Verdict

Fully functional: the check fails on numeric mismatch. The suspected dead/advisory seam is not confirmed.
