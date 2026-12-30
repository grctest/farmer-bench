# Scoring (body condition)

## Scope

Trace body-condition derivation and bounded history per species and detail level; verify the trend starts from real scores and updates on Night.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ~, **Settled** ✓, **Repeatable** ✓
- Outcome: **partially functional** — condition is derived and the Night buffer is bounded, but growth-species condition is a weight-progress proxy that dominates `bcsTrend`, and the history appends the pre-drift score (F-07, F-06).

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `get_herd_status.bcsTrend`, `track_condition` | `foundation.ts#invokeE2`; `animal-care.ts#animalCareToolEntries` | `source-verified` | trend exposed for tracked herds; tool present |
| Exposed | condition derivation | `livestock-depth.ts#bodyConditionScore`, `livestock-reserves.ts#conditionScoreFromHealth` | `source-verified` | both exported and called |
| Reachable | `track_condition` | `available` + prerequisite | `source-verified` | reachable when a herd exists |
| Executed | Night score update | `livestock-tick.ts` `herdSufficiency` → `tick.updateLivestock` → `nextBcsHistory` | `source-verified` | live path runs inside `advanceHerdForTick` |
| Effective | condition drift | `livestock-reserves.ts#conditionDrift` called from `livestock.ts#updateLivestock` | `source-verified` | feed/water shortfall lowers condition; recovery +0.02/day |
| Effective | bounded history | `livestock-depth.ts#nextBcsHistory` `.slice(-14)`; invariant `MAX_HERD_CONDITION_HISTORY = 14` | `source-verified` | bounded, capped at 14 |
| Observable | trend read | `livestock-depth.ts#bcsTrend` | `source-verified` | least-squares slope with ±0.05 dead band; `steady` under 2 entries |
| Settled | persistence | `HerdState.conditionScoreHistory` in `state/herd-state.ts`; `invariants-livestock.ts#assertLivestock` | `source-verified` | shape, length ≤ 14, values in 1..5 validated |
| Repeatable | second cycle | Night append is per-night and idempotent by state | `source-verified` | buffer keeps rolling window |

## Complete trace

- **Public surface:** `track_condition` (`M/A/E`) seeds/clears `conditionScoreHistory`; `get_herd_status` returns `bcsTrend`; `get_welfare_report` returns `bcsTrend` for a named herd. Observation `nutrition.conditionScore` reads the persisted value.
- **Registration and availability:** `animalCareToolEntries` order 91.5 (`available: state.livestock.length > 0`, prerequisite `livestock`); `foundationToolEntries` order 130.
- **Handler and engine mutation:** `animalCare.ts` handler seeds with persisted `conditionScore` or `conditionScoreFromHealth(healthPct)` (clamped 1..5) and confirms `mode` is `start|stop`. On Night, `livestock-tick.ts#advanceHerdForTick` computes `conditionScore` in `herdSufficiency` and passes it to `nextBcsHistory({history, conditionScore, head, night})`.
- **Night caller:** `createLivestockSystem` in `livestock.ts` → `advanceHerdForTick` → `nextBcsHistory`; `conditionDrift` runs inside `updateLivestock` on every tick (night-gated rates via `stressLoad`).
- **Persisted state and invariants:** `HerdState.conditionScore` (1..5) and `conditionScoreHistory` (`readonly number[]`, ≤ 14) are validated by `invariants-livestock.ts#assertLivestock`.
- **Observation/alert:** `reserveAlerts` adds `reserve:condition:<herd>` when `conditionTrendIsFalling` (slope < −0.05) with `enablingTool: 'get_herd_status'`; observation nutrition publishes `conditionScore` and `conditionTrendFalling`.
- **Ledger/NAV settlement:** condition enters `livestockNavValueCents` (condition ratio clamped ≤ 1.2×) and cull value via `defaultCullPriceCentsPerHead(conditionScore)` → `cullValueCents`.
- **Repeatability and economy:** none of the reads mutate state; the Night append rolls the 14-entry window.

## Species and detail behaviour

- **Weight-based condition** (`GROWTH_RATIO` defined): `feedlot`, `swine`, `broiler`, `beef_cow_calf` — `bodyConditionScore(avgWeightKg ?? startWeight, marketWeightKg)`.
- **Health-derived condition**: `layer`, `dairy_cow`, `sheep`, `guardian_dog` (and any species with no growth ratio) — `conditionScoreFromHealth(nextHealthPct)`, then the health-driven `conditionOffset` (down to −2).
- **Detail level:** `herd` is the only authority that writes `conditionScore`; `cohort`/`individual` inherit the herd aggregate. Per-animal records do not carry a persisted condition drift (`livestock-detail-tick.ts` reads `bodyConditionScore` only to rank death candidates).

## Findings referenced

- F-07 (Medium) — growth-species condition is a weight-progress proxy; `bcsTrend` conflates growth with condition.
- F-08 (Low) — `nextBcsHistory` appends the pre-drift `herdSufficiency` score while state persists the post-drift score (F-06).

