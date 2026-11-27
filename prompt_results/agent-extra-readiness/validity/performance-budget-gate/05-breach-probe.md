# Stage 5 — Breach probe

Intent: inflate one p95 past the baseline tolerance and see whether publication is blocked or only annotated.

## Probe actually run (runtime-probed)

Command: inline `bun -e` importing `comparePerformanceProfile` and `checkBudget`; synthetic `PerformanceProfile` with one sample `{label:'scoring_full', p95Ms:751, ...}`.

Result:
```
{"pass":false,"failures":["scoring_full: p95 751ms > 750ms"]}
checkBudget('phase_commit',10) -> RangeError: unknown performance budget: phase_commit
```

Baseline tolerance confirmed from `PERFORMANCE_BASELINE`: `scoring_full` expected 250 ms × 3 = 750 ms.

## Interpretation

| Question | Answer | Class |
|---|---|---|
| Does `comparePerformanceProfile` report failure? | Yes, with the exact gate id and numbers. | runtime-probed |
| Does that failure reach `validityReleaseReport`? | No — no caller; `ValidityEvidence` has no performance field (`gates.ts:151-166`). | source-verified |
| Can a budget check even express the breach? | No — budget and baseline label vocabularies are disjoint except `provider_day`; `checkBudget('phase_commit')` throws. | runtime-probed + source-verified |

## Verdict
**Only annotated.** The breach produces a string in a returned object that no production consumer reads. There is no published evidence artifact containing it: `--self-check` output has `performance` (budget checks) but no `profile`/`profileCompare` key; `--collect` output has `evidence`, `report`, `missing`, `publishable`, `baselineGate` but no performance field.

## Fix
Emit `performance.profileCompare` in both script outputs and feed `profileCompare.failures` into a blocking gate (see [findings-and-fixes.md](findings-and-fixes.md) F1/F2).
