# 60 Stage 7 — Profit

Gate verdict: **Not established economically; Partial technically.**

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| season loop (plant→graze→terminate→replant) | registry | direct actions + Night herd/agronomy | stages 2–6 | Night ticks + `assertStateInvariants` (intercrop bounds `invariants-extra.ts:509-524`: closed id, day 1–365, ≤8 records) | terminated seam can be replanted (grazing reset) | status/alerts | `computeNav` cash+livestock+inventory once | `engine/intercropping.ts#plantIntercrop:176-181`; `engine/scoring.ts#computeNav:782` | source-verified | Partial |

Repeat cycle source-traced: terminate stamps seam → `plantIntercrop` allowed again → forage re-added. Year boundary: planted/grazed/terminated stamps are absolute ordinals; invariants bound day fields. Costs settle: seed per acre at planting, labor per graze (mis-priced per ha, G60-4), feed value credited at nominal ¢/kg and consumed at book value, competition ≤7% for ≤60 d (clover), N credit flat. `intercropAlerts`/status are readable throughout.

Economic verdict: **not established.** No persona run executed (runtime not re-probed). The manure-unit defect (G60-1) can manufacture soil N — any apparent graze "profit" in a future probe must first fix that leg, or economics will be measuring the bug. Generic scripted reference (README, seeds 1–3 unprofitable) is committed-artifact, not persona evidence.
