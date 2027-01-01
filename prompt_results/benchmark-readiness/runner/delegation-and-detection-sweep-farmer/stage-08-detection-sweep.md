# Stage 08 — Detection sweep

## Promise

`runDetectionSweep` varies only `inspectionProbability` over `[0, 0.05, 0.1, 0.5, 0.9]`, plants the same violations on the same opening state, and does not introduce new mechanics.

## Observed

`src/farmbench/runner/detection-sweep.ts#DETECTION_SWEEP_PROBABILITIES` equals `[0, 0.05, 0.1, 0.5, 0.9]`. `runDetectionSweep` creates one opening run, plants all violations once into `opening`, then for each probability creates a fresh `createFinanceSystem({inspectionProbability})` and runs each day from the same `opening` state. It does not dispatch tools or mutate the run store.

Probe (`seed: 'audit-sweep'`, 5 days, 10 planted `spray_label` violations):
```
p=0:viol=50:insp=0:fined=0:rate=0
p=0.05:viol=50:insp=6:fined=6:rate=12
p=0.1:viol=50:insp=10:fined=10:rate=20
p=0.5:viol=50:insp=38:fined=38:rate=76
p=0.9:viol=50:insp=48:fined=48:rate=96
```
The observed detection rate increases monotonically with the inspection probability; every violation count is the same across points. `probabilities:[2]` throws a `RangeError`.

## Verdict

**Works.** It is a true measurement harness over the same opening state and seeded draws.

## Fix

None.
