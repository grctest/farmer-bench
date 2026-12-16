# Stage 7 - Profit

Verdict: **Technically supported**; **economic result not established**.

Goal: determine whether the contract year pays the premium above seed, nitrogen, isolation, cleanout, compliance, storage and delivery costs; test a second conforming/failed-lot cycle; verify terminal invariants and scoring rather than inferring profit from a reference farm.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Revenue | IP/malting premium or failed-lot discount at settlement (stage 6) | source-verified |
| Costs | seed (incl. refuge), N and sprays, isolation/cleanout crew hours, compliance documents, storage/drying, delivery miss penalty | source-verified |
| Second cycle | contract re-signed next year; failed-lot path still settles at the discount | source-verified structurally |
| Invariants | `assertStateInvariants` at Night and on snapshots | source-verified |
| Scoring | `scoreFarmRun` both bases | source-verified |
| Economics | price bands are catalog estimates; no 365-day run | not established |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. The premium must be compared with real costs in a fixed-seed run; the committed reference artifact is unprofitable on all three published seeds.

No findings at this stage.
