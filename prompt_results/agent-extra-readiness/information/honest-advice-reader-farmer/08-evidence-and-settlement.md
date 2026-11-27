# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (line 11) is the honesty guarantee. `lat.md/providers.md#Fidelity and perturbation` (lines 25–29) says perturbation changes what the model sees, never canonical state. `lat.md/architecture.md#Run lifecycle` (lines 15–19) says each phase ends through `endPhase`/`runTick` and commits snapshots.

## Consolidated evidence (seed 1)

| Observable | Result | Verdict |
|---|---|---|
| `get_advice` registered / phase-available | true / true | pass |
| 24 paid reads through dispatcher | all `ok: true` | pass |
| Published `observation` has literal `truth` key | 0 / 24 | pass (literal) |
| Canonical truth ∈ `{value-error, value+error}` | **24 / 24** | **fail (derived leak)** |
| Source catalog contains `truth` | 0 / 8 sources | pass |
| Free read contains `truth` | false | pass |
| Bias/conflict/quality helpers with production callers | 0 of 5 named helpers | fail (advisory seams) |
| Knowledge flags consumed by a risk roll | 0 (write/dedup/display only) | fail (advisory seam) |
| Advice value/error in notices or alerts over 1460 ticks | 0 hits | pass |
| Full-year run | 1460 ticks, `navCents: 21175513`, finalHash `dbf0ca3e…` | season completes |

## Verdict

The guard is **leaky**. The season runs end to end and the notification surface is clean, but the central promise — that a paid read cannot reveal ground truth for free — is defeated by the observable `error` field on the very first request. An agent following the audit persona reconstructs the concealed value in 24/24 seed-1 reads without canonical access. Two adjacent honesty-adjacent contracts (conflict discount, knowledge-flag risk reduction) are also advisory-only because their helpers have no live production callers; those do not leak truth but do make the published claims untrue.

## What works

- Registration, dispatch, settlement of the paid visit, source-catalog redaction, free-read redaction, and the 1460-tick season are all functional and observable.
- Settlement/notice surfaces do not disclose the concealed value.

## What is broken or missing for an AI agent

- F1 (Critical) derived-truth leak via `value`+`error`.
- F2 (High) public truth-bearing type with conventional redaction.
- F3/F4 (High) dead helper chains for conflict and knowledge flags.
- F5 (Medium) no orientation hint for advice tools/sources.
- F6 (Medium) no regression guard that derived fields cannot reconstruct truth.

## Fix

Apply the exact file/symbol fixes in [findings-and-fixes.md](../findings-and-fixes.md), then rerun `probes/probe-advice-leak.ts` (expect `candidateSetContainsTruth: 0`) and `probes/probe-settlement.ts` (expect 0 leak hits) on seed 1.

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:7-11`; `lat.md/providers.md#Fidelity and perturbation:25-29`; `lat.md/architecture.md#Run lifecycle:15-19`; `probes/out-advice-leak.json`, `probes/out-orientation.json`, `probes/out-settlement.json`, `probes/out-run-seed1.json`, `probes/out-smoke.txt` (captured in the probe log).
