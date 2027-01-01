# 12. Evidence

## Fixed-seed in-process exercise (no live provider)
```
pilot.N: 5
pilot.policy: median-of-N
pilot.stable: false
pilot.reason: unstable models: alpha (n=1, failures=0%), beta (n=1, failures=0%); fewer than 2 shared-seed repeats (1); fix harnesses before the full season
pilot.subN.stable: false
pilot.ranges: [{"m":"alpha","b":null,"s":null},{"m":"beta","b":null,"s":null}]
curriculum.grade: {"passed":true,"scorePct":100,"failedCalls":0}
human.callerSupplied: true
human.modelRowsExcluded: true
human.basis: rejected-at-ingest
human.rejectNonHuman: threw: human baseline report accepts only human reco
compare: {"advisory":true,"ranked":false,"dims":["labelled-only"],"unmatched":[]}
tool: {"phase":"*","readOnly":true,"domain":"human_baseline"}
cohorts: ["novice","experienced","expert"]
scenarios: ["read-the-farm","plant-a-field","price-a-contract","harvest-a-field"]
```

## What works
- Pilot instability reporting, capability-evidence nulls, human separation, advisory comparison and the read-only tool contract all behave as documented.
- A model row cannot enter the human report; a human row cannot be ranked.

## Gaps
- Model-key grouping differs from the season board (provider+modelKey).
- The read tool's record source is unwired.

## Fix
- See `findings-and-fixes.md`.

