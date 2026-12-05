# 59 Stage 7 — Profit

Gate verdict: **Not established economically; Partial technically.**

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| season loop | registry | dispatcher/scheduler/agronomy | stages 1–6 | Night labor/agronomy + `assertStateInvariants` | soil/compaction carry across year (`deepCompactionCarryover` absolute ordinals; drainage stamps bounded `assertDrainageState`) | observation | `computeNav` includes cash, soil/compaction environmental bucket (lat `scoring.md:27`) once | `engine/scoring.ts#computeNav:782`; `engine/state/invariants.ts:118` | source-verified | Partial |

Costs that do settle: tile 95,000¢/ac install, engine repair cost, till/plant fuel+wear (policy/override multipliers), lost windows (opportunity cost only — never posted, correctly not minted). Repeat wet-spell/reopen cycle is source-traced (drainage lowers WFPS → `tileReopensField` → `trafficable` next tick); year boundary: work-window cache rolls day 365→next year day 1, deep compaction carries ×0.9/yr.

Economic verdict: **not established** — no persona run executed (runtime not re-probed); generic scripted reference is unprofitable seeds 1–3 (committed-artifact, README). Tile payback depends on freeze-vs-wet mix: lat `weather.md:63` notes shipped profiles are mostly freeze-driven non-trafficable days, and tile never reopens frozen ground — so the drainage edge may rarely bind in the shipped seeds. That is a calibration observation, not a profitability proof either way.
