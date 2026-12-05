# Stage 6 — Condition follow-through

Gate verdict: **Partially functional** (source-verified). BCS/history/trend/hazard helpers all have live production callers (HW-04 verified); real weight/condition reach welfare and sale value through tick recomputation, with the weigh-default caveat from stage 3.

## Evidence matrix

| Helper/tool | Live caller chain | Effect | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| `track_condition start|stop` | tool → seam; Night appends | bounded 14-entry history in tick | `animal-care.ts:849-901`; `livestock-tick.ts:1671 nextBcsHistory` | source-verified | Executed ✓ |
| `bodyConditionScore(kgLive,kgTarget)` | tick helper per herd per tick | conditionScore from avgWeight (or start weight) + health offset | `livestock-depth.ts:18`; `livestock-tick-helpers.ts:287-306` | source-verified | Effective ✓ |
| `bcsTrend(scores)` | `get_herd_status`, `get_welfare_report`, `track_condition` | trend readout only (no settlement) | `livestock-depth.ts:44`; callers `foundation.ts:440`, `animal-care.ts:826,896` | source-verified | Observable ✓ |
| `conditionDrift` | `livestock.ts:311` tick path | drift applied in herd update | `livestock-reserves.ts:138` | source-verified | Effective ✓ |
| `feedHazardTrigger`/`feedHazardLotNotice` | `feedHazardLotNotice` ← tick (`livestock-tick.ts:1427`) with `uniqueNoticeId` | hazard notice + health penalty path | `livestock-depth.ts:91-129` | source-verified | Executed ✓ (HW-04 resolved) |
| `get_welfare_report` after session | derived from tick health/condition | welfare index/premium | `animal-care.ts:803-845` | source-verified | Observable ✓ |
| `manage_livestock inspect|reserves|feed`, `get_herd_status` | standard livestock paths | reserves/feed consume conditionScoreHistory trend (`livestock-reserves.ts:812 conditionTrendIsFalling`) | biosecurity/stage-1 traces | source-verified | Effective~ |

## Trace
- No dead helpers found among the prompt list: every named symbol has ≥1 production caller (grep-verified + read). `bcsTrend` is readout-only by construction (returns trend struct; settlement reads fall via `conditionTrendIsFalling` on history, tick writes conditionScore itself).
- Post-session path: weigh stamps avgWeight + history entry → next tick recomputes conditionScore from that weight (stage 3) → welfare index/sale multipliers read persisted health/condition/procedures. Drench affects parasite/health only via treatment record + resistance state — **no direct condition write** in `runDrenchDecision` (effect is via Night parasite load/health folds, indirect and slow; agent sees efficacy number immediately but condition change is deferred/probabilistic).
- `track_condition` start on a herd with no conditionScore seeds empty history (`animal-care.ts:885-895`); tick appends only when history seam present (`nextBcsHistory` at tick:1671 with `history: herd.conditionScoreHistory`) — start/stop semantics verified.
- Sale value: weigh default-weight caveat (stage 3 HW-C2) propagates here — conditionScore computed from a stamped 600kg adult default for an unweighed calf herd reads as prime condition. Tick uses `avgWeightKg ?? startWeight[str]` — once stamped, default path no longer consulted.

## Gate assessment
Exposed ✓, Executed ✓, Effective ✓~ (HW-C2 upstream), Observable ✓, Settled via welfare/sale multipliers (existence verified).
