# Stage 8: Evidence and settlement

Does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

- Stage gate: Repeatable/economical + Settled
- Verdict: Not verifiable

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Purchase + decision link exists for scouting | Pass | `field-work.ts:400`, `field-work-resistance.ts:120` |
| Purchase + decision link exists for trial | **Fail** | no consumer of `recommendedVarietyId` |
| A/B executed | **Not run** | runtime not re-probed |
| ROI sign determined | **Undetermined** | requires runtime |

## Trace

- Tool/schema: purchase + downstream.
- Registration/availability: as above.
- Handler: n/a.
- Engine mutation: n/a for the diff.
- Scheduler/Night caller: season settlement.
- Persisted state/invariants: final state.
- Observation/alert: n/a.
- Ledger/NAV: the diff target.
- Source symbol: `src/farmbench/engine/strip-trials.ts:248`
- Evidence class: source-verified for wiring; runtime unavailable

## What works

Paid information is real (cash leaves) and at least one path (scouting) reaches a decision gate.

## What is broken or missing for an AI agent

Whether the information pays for itself is unknown, and the trial path cannot affect a decision at all. The honest verdict for the ROI lens is that it is unproven, with one concrete dead-end.

## How to verify later

As in stage 7; additionally fix [F09-01](findings-and-fixes.md#f09-01) so the trial can be part of an A/B.
