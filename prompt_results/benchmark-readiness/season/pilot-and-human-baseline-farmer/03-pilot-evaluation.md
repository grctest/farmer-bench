# 3. Pilot evaluation

## Contract
`evaluatePilot` flags instability for fewer than 5 attempts or failure rate above 0.2, and uses the median-of-N policy (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `evaluatePilot` computes `medianNavCents` via the shared `pilotMedian`, `median-of-N`, and sets `stable = false` when `failureRate > 0.2` or `runCount < PILOT_OFFICIAL_N`, plus a fewer-than-2-repeats problem.
- Probe: `pilot.stable: false`; `pilot.reason: unstable models: alpha (n=1, failures=0%), beta (n=1, failures=0%); fewer than 2 shared-seed repeats (1); fix harnesses before the full season`.
- Probe: `pilot.subN.stable: false`.

## What works
- Instability thresholds, median aggregation and instability reasons are live.

## Gaps
- The "fewer than 5" threshold applies to attempts per model, not total; a one-model pilot with 5 attempts passes, consistent with the policy.
- The fingerprint hashes model/runCount/median and shared seeds, not the full model stats; reasonable as a summary.

## Fix
- None.

