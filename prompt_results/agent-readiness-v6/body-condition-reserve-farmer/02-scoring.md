# 66 Stage 2 — Scoring (body-condition derivation + trend)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `track_condition{herdId, mode:start\|stop}` (01); `manage_livestock action=reserves` read (03) | `animal-care.ts:849` |
| Registration | Single `track_condition` entry 91.5 | as above |
| Handler | Start seeds history; tick: `herdSufficiency` computes condition (below), `nextBcsHistory` appends rounded score Night-only, cap −14 slice | `animal-care.ts:885-898`; `engine/livestock-depth.ts#nextBcsHistory:149-162`; `engine/livestock-tick.ts:1671-1678` |
| Mutation | Persisted on herd: `conditionScore` (via updated herd → `thermallyStressed` spread) + `conditionScoreHistory` when tracked; untracked herds keep legacy state bit-identical (history stays undefined) | `livestock-tick.ts:579-597,1716-1731`; `engine/livestock.ts#updateLivestock:309-344` |
| Night caller | `createLivestockSystem→advanceHerdForTick` (all phases, append gated `night`) | `engine/livestock.ts#createLivestockSystem:362`; `engine/systems.ts:183` |
| State | `HerdState.conditionScore?:1..5`, `conditionScoreHistory?`, `tickConditionOffset` | `livestock-tick-helpers.ts:287-306` |
| Observation | `get_herd_status.conditionScore` (fallback `conditionScoreFromHealth(healthPct)` when unset) + `bcsTrend{}` | `foundation.ts:400-402,440` |
| Ledger/NAV | Condition feeds mortality (05), NAV herd value ratio (zone-observability bounded condition ratio, grep-verified symbol exists), cull pricing (07/BC-03) | `engine/zone-observability.ts:336-338` |
| Evidence class | source-verified | — |
| Gate verdict | **Functional** | below |

Derivation (per tick, `herdSufficiency` at
`engine/livestock-tick-helpers.ts:287-306`):
- Species with growth ratio: `bodyConditionScore(avgWeight, capWeight)` —
  ratio ≥0.9→5, ≥0.8→4, ≥0.7→3, ≥0.6→2 else 1
  (`engine/livestock-depth.ts:18-25`).
- Species without: `conditionScoreFromHealth(healthPct)=clamp(1+health/100×4)`
  (`engine/livestock-reserves.ts:126-131`).
- Then health-based offset: `conditionOffset` moves 25%/tick toward
  `−min(2, (100−health)/100×1.5 + hazardPenalty)`, clamped [−2,0]; final
  score clamped [1,5]. Then `updateLivestock` applies `conditionDrift`
  (feed/water/thermal/disease/deficiency, `livestock-reserves.ts:138-190`)
  when conditionScore defined.
Trend: `bcsTrend` least-squares slope, ±0.05 dead band, <2 entries →
steady/0 (`livestock-depth.ts:44-77`). Weigh sessions also seed history at
muster (`engine/herd-work.ts:362`, grep-verified caller).

## Gates

- **Exposed/Reachable: Pass** (track_condition visible once livestock exists).
- **Executed: Pass** — Night append is live; start-from-empty works
  (`[]` history appends first Night score; `nextBcsHistory` requires
  `history!==undefined`, which `[]` satisfies).
- **Effective: Pass** — condition is persisted truth consumed by mortality,
  NAV, breeding windows and cull prices; not a caller label.
- **Observable: Partial** — trend visible; no hint to enable tracking (66-L1);
  health-derived vs weight-derived basis is not labelled per herd in the read
  (agent cannot tell which derivation produced a score).
- **Settled/durable: Pass** — bounded, persisted, survives ticks.
- **Repeatable: Pass** — stop clears seam; restart reseeds from current score.

Finding → **66-L1** only (discoverability/basis label). No BC scoring defect.
