# Causal-chain matrix — peach orchard

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams, runtime **not re-probed**. Profile `peach`: 800 chill, dormancy 350–60 (wrap), thinning 90–150, bearing age 3, biennial 0.12, target load 60%, establishment 1,500,000¢/ac, prune 22,000, thin 30,000, 15,000 lb/ac at 50¢/lb.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: establish, prune/thin annually, harvest at bearing age | None | Block + NAV structure | Yield factor near profile | None | Care stamps/history persist | Normal paid care | Status shows bearing/windows | Fruit lot at book value | Posts once | source-verified |
| Neglected: skip a bearing-year prune | Omitted care | No stamp | ×0.85 at harvest; overdue alert | None | Drag persists via stamp | Paid prune next window | `perennial:prune` alert | Lower lot value | Once | source-verified |
| Delayed: thin after 90–150 | Late care | Rejected by `inWindow` | Load stays high → overload penalty | None | Load persists | Thin next year | Window alert | Lower grade | No charge on rejection | source-verified |
| Severe/repeated: overload + biennial | Thin above 60% or skip | Load penalty | `×0.88` biennial | None | History ≤4 | Paid thin, partial | Status | Lower yield | Bounded 0.6–1.2 | source-verified |
| Cross-entity: disease from another block | Diseased predecessor | Pressure recorded | Replant succession at establishment | `orchardReplantSuccessorPressure` only | Pressure persists | Establish elsewhere | Status | Lower factor | No in-season spread | source-verified (F2) |
| Year-boundary: skip harvest in a bearing year | No harvest | No lot | `recordBlockSkippedYear`; no carry cost | None | Marker persists | Harvest next year | Status | No cash, no penalty | No phantom revenue | source-verified |
| Attempted recovery: paid prune/thin/harvest/sell | Paid actions | Stamps/load fixed | Bounded improvement | None | Residual history | Costs once | Status | Improved lot | Posted once | source-verified |
| Attempted bypass: `plant_crop` peach, advisory inflation, relabel liened lot, remove at undepreciated cost | Invalid action | Rejection | None | None | Block unchanged | None | Error code | No sale; refusal | No mint | source-verified |
