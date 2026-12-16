# Causal-chain matrix — strawberry planting

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for stand-loss/second season), `realism_v1` for weather seams, runtime **not re-probed**. Profile `strawberry`: 400 chill, dormancy 340–60 (wrap), thinning 90–150, bearing age 1, biennial 0.05, target load 75%, establishment 600,000¢/ac, prune 12,000, thin 18,000, 14,000 lb/ac at 110¢/lb; `FAST_BEARING_PERENNIAL_PROVISIONAL` with a tolerance-derived haircut (50% fallback).

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: establish, prune/thin, harvest in bearing year | None | Block + NAV structure | Yield factor near profile | None | Care stamps/history persist | Normal paid care | Profiles disclose provisional tag | Haircut lot sold at book value | Posts once | source-verified |
| Neglected: skip prune in the bearing year | Omitted care | No stamp | ×0.85 at harvest; overdue alert | None | Drag persists via stamp | Paid prune next window | `perennial:prune` alert | Lower lot value | Once | source-verified |
| Delayed: thin after 90–150 | Late care | Rejected by `inWindow` | Load stays high → overload penalty | None | Load persists | Thin next year | Window alert | Lower grade | No charge on rejection | source-verified |
| Severe/repeated: overload + biennial | Thin above 75% or skip | Load penalty | ×0.95 biennial | None | History ≤4 | Paid thin, partial | Status | Lower yield | Bounded 0.6–1.2 | source-verified |
| Cross-entity: disease from another block | Diseased predecessor | Pressure recorded | Replant succession at establishment | `orchardReplantSuccessorPressure` only | Pressure persists | Establish elsewhere | Status | Lower factor | No in-season spread | source-verified (F2) |
| Year-boundary: skip harvest in the bearing year | No harvest | No lot | `recordBlockSkippedYear`; no carry cost | None | Marker persists | Harvest next year | Status | No cash, no penalty | No phantom revenue | source-verified |
| Attempted recovery: paid prune/thin/harvest/sell | Paid actions | Stamps/load fixed | Bounded improvement | None | Residual history | Costs once | Status | Improved lot | Posted once | source-verified |
| Attempted bypass: demand unhaircut value or relabel liened lot | Caller claim | Truth unchanged | None | None | Haircut persists | None | Sale refusal/disclosure | `INVALID_SALE`/lien refusal; haircut re-disclosed | No mint | source-verified |
