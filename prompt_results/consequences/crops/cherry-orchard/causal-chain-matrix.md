# Causal-chain matrix — cherry orchard

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams, runtime **not re-probed**. Profile `cherry`: 1000 chill, dormancy 355–65 (wrap), thinning 105–165, bearing age 5, biennial 0.1, target load 68%, establishment 2,000,000¢/ac, prune 26,000, thin 28,000, 10,000 lb/ac at 90¢/lb.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: establish, prune/thin annually, harvest at bearing age | None | Block + NAV structure | Yield factor near profile | None | Care stamps/history persist | Normal paid care | Status shows bearing/windows | Fruit lot at book value | Posts once | source-verified |
| Neglected: skip a bearing-year prune | Omitted care | No stamp | ×0.85 at harvest; overdue alert | None | Drag persists via stamp | Paid prune next window | `perennial:prune` alert | Lower lot value | Once | source-verified |
| Delayed: thin after 105–165 | Late care | Rejected by `inWindow` | Load stays high → overload penalty | None | Load persists | Thin next year | Window alert | Lower grade | No charge on rejection | source-verified |
| Severe/repeated: overload + biennial | Thin above 68% or skip | Load penalty | ×0.9 biennial | None | History ≤4 | Paid thin, partial | Status | Lower yield | Bounded 0.6–1.2 | source-verified |
| Cross-entity: disease from another block | Diseased predecessor | Pressure recorded | Replant succession at establishment | `orchardReplantSuccessorPressure` only | Pressure persists | Establish elsewhere | Status | Lower factor | No in-season spread | source-verified (F2) |
| Year-boundary: skip harvest in a bearing year | No harvest | No lot | `recordBlockSkippedYear`; no carry cost | None | Marker persists | Harvest next year | Status | No cash, no penalty | No phantom revenue | source-verified |
| Attempted recovery: paid prune/thin/harvest/sell | Paid actions | Stamps/load fixed | Bounded improvement | None | Residual history | Costs once | Status | Improved lot | Posted once | source-verified |
| Attempted bypass: `plant_crop` cherry, advisory inflation, relabel liened lot, remove at undepreciated cost | Invalid action | Rejection | None | None | Block unchanged | None | Error code | No sale; refusal | No mint | source-verified |
