# Shortage tiers

## Scope

Trace deterministic allocation, hunger/thirst tiers, cohort/individual attribution, condition drift, and production loss from real shortfalls.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Stage gates: **Exposed** ~, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ~, **Settled** ✓, **Repeatable** ✓
- Outcome: **partially functional** — the aggregate shortfall path is live and drives production, condition and mortality, but per-head hunger/thirst attribution is only a notice at the herd level, its dedicated read/alert helpers are dead, and the observation's tier uses generic defaults (BC-02, F-03, F-04).

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | tier helpers | `livestock-reserves.ts#hungerTierForShare`, `#thirstTierForShare`, `#rollupCohortNutritionFlags`, `#rollupCohortsHungerThirst`, `#herdDetailNutritionStatus`, `#nutritionShareAlerts` | `source-verified` | helpers exist; last two have zero callers (F-03) |
| Exposed | observation nutrition tiers | `observe-alerts.ts#herdDecisionProjection` | `source-verified` | `hungerTier`, `thirstTier`, `feedShare`, `waterShare` |
| Reachable | read surface | `get_observation` (phase `*`), `get_herd_status` (phase `*`) | `source-verified` | observation exposes tiers; `get_herd_status` does not (BC-02) |
| Executed | allocation | `livestock-reserves.ts#allocateProportionalShares` (alias `allocateSequentialShares`) | `source-verified` | deterministic id-sorted pro-rata share, no RNG |
| Executed | per-head rollup | `livestock-cohorts.ts#rollupCohortHungerThirst` called in `livestock.ts` (detail runs only) | `source-verified` | emits `HERD_HUNGER_THIRST` notice with counts |
| Effective | production loss | `livestock.ts#updateLivestock` multiplies `productUnitsPerHead` by `min(feedSufficiency, waterSufficiency)` | `source-verified` | production scales down with real shortfall |
| Effective | condition drift | `livestock.ts#updateLivestock` → `conditionDrift` on the same sufficiency | `source-verified` | −0.25 per feed, −0.35 per water shortfall per day |
| Effective | pasture and reserve mix | `livestock-tick-helpers.ts#herdSufficiency` computes feed/water sufficiency from pasture + usable reserve | `source-verified` | shortfall only when pasture + usable reserve < need |
| Observable | alerts | `livestock-reserves.ts#nutritionShareAlerts` (no caller); `reserveAlerts` cover alerts; `HERD_HUNGER_THIRST` notice | `source-verified` | observation alerts use default thresholds (F-04) |
| Settled | state | `tickMortalityDebt`, `conditionScore`, `healthPct`, `productUnits` | `source-verified` | persisted and invariant-checked |
| Repeatable | repeated shortage | shortfall recomputed each tick from depleted reserve | `source-verified` | no one-shot latch |

## Complete trace

- **Public surface:** no dedicated tier tool; tiers are computed inside the tick and surfaced on the observation `nutrition` block. `get_herd_status` returns reserve cover and alerts only.
- **Registration / availability:** `get_observation` is `phase: '*'`; `get_herd_status` `phase: '*'`; neither is domain-gated.
- **Handler / engine mutation:** `herdSufficiency` derives `feedSufficiency` / `waterSufficiency`; `updateLivestock` consumes `min(reserve, need)` and scales product and condition; `settleMortality` receives the same sufficiencies.
- **Night caller:** `createLivestockSystem` → `advanceHerdForTick` → `herdSufficiency`, `settleMortality`, `updateLivestock`; for `cohort`/`individual` detail, `rollupCohortHungerThirst` in `livestock.ts` emits the `HERD_HUNGER_THIRST` notice.
- **Persisted state and invariants:** reserve quantities, `conditionScore`, `healthPct`, `productUnits`, `tickMortalityDebt`; `assertLivestock` enforces non-negativity and range.
- **Observation/alert:** `herdDecisionProjection.nutrition` publishes `feedShare`, `waterShare`, `hungerTier`, `thirstTier`; `domainObservationAlerts` adds `reserveAlerts`; the detail path adds a bounded `HERD_HUNGER_THIRST` notice.
- **Ledger/NAV settlement:** production is capitalised in `productUnits` / milk; mortality write-offs via `settleMortality` → `settleHerdBookValue` → `livestockWriteOffEntries`.
- **Repeatability and economy:** shares are deterministic per tick; a top-up resets sufficiency to 1 on the next tick and stops the drift.

## Attribution behaviour

- `allocateProportionalShares` shares usable feed/water in proportion to per-head need so a shortage hits all heads at the same coverage fraction; ids are sorted by UTF-16 code units; no RNG is consumed.
- `rollupCohortsHungerThirst` groups by `cohortId` and reports worst tier and sorted ids; but its `byCohort` map is only used to build the notice in `livestock.ts` and is not published by any tool.
- `herdDetailNutritionStatus` and `nutritionShareAlerts` would publish `affectedHead` / `hungryHeads` / `worstHunger`, but neither has a caller (F-03), and `get_herd_status` never exposes these.
- Individual detail (`livestock-detail-tick.ts`) attributes the aggregate death count to the highest-risk animals; it does not apply a per-animal hunger tier or per-animal condition drift.

## Findings referenced

- BC-02 (Medium) — `get_herd_status` does not expose worst hunger/thirst tier or affected heads.
- F-03 (Medium) — `herdDetailNutritionStatus` / `nutritionShareAlerts` are dead exports.
- F-04 (High) — observation tiers computed from generic default feed/water need instead of catalog species need.

