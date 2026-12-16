# Causal-chain matrix — grape vineyard

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams, runtime **not re-probed**. Profile `grape`: 700 chill, dormancy 345–60 (wrap), thinning 110–170, bearing age 3, biennial 0.07, target load 70%, establishment 2,200,000¢/ac, prune 28,000, thin 26,000, 8,000 lb/ac at 80¢/lb.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: establish with training system, prune/thin annually, harvest at bearing age | None | Block + NAV structure | Yield factor near profile | None | Care stamps/history persist | Normal paid care | Status shows bearing/windows | Fruit lot at book value | Posts once | source-verified |
| Neglected: skip a bearing-year prune | Omitted care | No stamp | ×0.85 at harvest; overdue alert | None | Drag persists via stamp | Paid prune next window | `perennial:prune` alert | Lower lot value | Once | source-verified |
| Delayed: thin after 110–170 | Late care | Rejected by `inWindow` | Load stays high → overload penalty | None | Load persists | Thin next year | Window alert | Lower grade | No charge on rejection | source-verified |
| Severe/repeated: overload + biennial | Thin above 70% or skip | Load penalty | `×0.93` biennial | None | History ≤4 | Paid thin, partial | Status | Lower yield | Bounded 0.6–1.2 | source-verified |
| Cross-entity: disease from another block | Diseased predecessor | Pressure recorded | Replant succession at establishment | `orchardReplantSuccessorPressure` only | Pressure persists | Establish elsewhere | Status | Lower factor | No in-season spread | source-verified (F2) |
| Year-boundary: skip harvest in a bearing year | No harvest | No lot | `recordBlockSkippedYear`; no carry cost | None | Marker persists | Harvest next year | Status | No cash, no penalty | No phantom revenue | source-verified |
| Attempted recovery: paid prune/thin/harvest/sell | Paid actions | Stamps/load fixed | Bounded improvement | None | Residual history | Costs once | Status | Improved lot | Posted once | source-verified |
| Attempted bypass: `plant_crop` grape, advisory inflation, relabel liened lot, remove at undepreciated cost | Invalid action | Rejection | None | None | Block unchanged | None | Error code | No sale; refusal | No mint | source-verified |
