# 06 — Condition follow-through

**Post-remediation status (2026-12-31): Fully functional.** HWD-07 and HWD-09
are implemented and verified.

**Pre-remediation snapshot (2026-12-29): Partially functional.** The condition chain is live and wired:
`track_condition` seeds/clears the bounded 14-entry history,
`nextBcsHistory` appends nightly on the live tick, `bcsTrend` and
`conditionDrift` are called from real paths, `bodyConditionScore` is called from
the tick helpers, and `feedHazardTrigger` runs through `feedHazardLotNotice`
from `advanceHerdForTick` (old HW-04 resolved). The gap is scope: condition and
weight reach **sale value**, not **welfare** (`herdWelfare` reads neither) and
only partially growth (`weightAtAgeKg` prices an unweighed herd).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| `track_condition` | `tools/registry/animal-care.ts` order 91.5, phase `M/A/E`, available when `state.livestock.length > 0`; `mode=start` seeds a 1-entry buffer from `conditionScore` or `conditionScoreFromHealth(healthPct)`, `mode=stop` deletes `conditionScoreHistory`; returns `tracking`, `history`, `bcsTrend` | `source-verified` |
| `get_welfare_report` | order 91: `herdWelfare(state, herd)` + `careDutyCoverage`; adds `bcsTrend` when the herd has a history; farm-level call returns `farmWelfare` | `source-verified` |
| `get_herd_status` | publishes `bcsTrend(herd.conditionScoreHistory ?? [])`, `avgWeightKg` (+`weightEstimated`), `reserves`, `care`, `drench`, `fridge` | `source-verified` |
| `manage_livestock action=inspect` | herd report via `tools/registry/foundation.ts#herdStatus` and `tools/livestock/registry-livestock.ts#manageLivestock` | `source-verified` |
| `manage_livestock action=reserves` | `tools/livestock/registry-livestock-depth.ts`: `reserveQualityReport` inputs + `reserveCoverageDays`, `dailyMortality`; reads persisted reserves | `source-verified` |
| `manage_livestock action=feed` | persists ration feed into reserves through the live handler; reserve sufficiency feeds `conditionDrift` on the next tick | `source-verified` |
| `conditionDrift` | `engine/livestock-reserves.ts#conditionDrift` (+0.02/day baseline, −0.35 water, −0.25 feed, −0.2 disease) called from `engine/livestock.ts#updateLivestock` inside the daily tick | `source-verified` |
| `bodyConditionScore` | `engine/livestock-depth.ts#bodyConditionScore` (weight/target ratio 0.9/0.8/0.7/0.6 → 5..1), called by `engine/livestock-tick-helpers.ts` and `liveSince` helpers; also re-exported through `livestock.ts` | `source-verified` |
| `bcsTrend` | `engine/livestock-depth.ts#bcsTrend` (least-squares slope, ±0.05 dead band, steady under 2 entries), called from `get_herd_status` (`foundation.ts`), `get_welfare_report`/`track_condition` (`animal-care.ts`), and `herdDecisionProjection` (via `conditionTrendIsFalling`) | `source-verified` |
| `nextBcsHistory` | `engine/livestock-depth.ts#nextBcsHistory` (cap 14, night-only for the tick path), called from `engine/livestock-tick.ts#advanceHerdForTick` (nightly) **and** from `engine/herd-work.ts#runWeighSession` (daytime, forced `night: true` — HWD-07) | `source-verified` |
| `feedHazardTrigger` | `engine/livestock-depth.ts#feedHazardTrigger` → `feedHazard`; called by `feedHazardLotNotice` → `engine/livestock-tick.ts#advanceHerdForTick` on a hazardous active ration lot (first night, `uniqueNoticeId('NOTICE-FEEDHAZARD-...')`) — old HW-04 resolved | `source-verified` |
| Bounded history | `nextBcsHistory` slices to `-14`; `assertStateInvariants` validates `conditionScoreHistory` length/values | `source-verified` |
| Welfare | `herdWelfare` (`engine/livestock-welfare.ts`) reads space/housing/health/bedding/SCC/care/procedure/facility — **not** `conditionScore` or `avgWeightKg` (HWD-09) | `source-verified` |
| Sale value | `cullValueCents` (condition factor 0.6 + (score−1)/4·0.4), `liveSaleListedPriceCentsPerHead`, `auctionBookValueCentsPerHead` (0.85 + (score−1)/4·0.3), `contractQualityGrade` all read `conditionScore`; `avgWeightKg` feeds cull/auction/processor valuation | `source-verified` |
| Growth | `weightAtAgeKg` is the unweighed price baseline; `avgWeightKg` is the weighed baseline for reporting and sale; growth itself is driven by reserve feed | `source-verified` |
| Observation | `herdDecisionProjection` publishes `nutrition.conditionScore`, `conditionTrendFalling`, `hungerTier`, `thirstTier`, `feedDaysRemaining`, `waterDaysRemaining`; `herdWorkAlerts`/`herdDecisionProjection` do not alert on a falling BCS | `source-verified` |

## After a session

- A `weigh` session writes `avgWeightKg` and appends a BCS observation
  (`conditionScoreHistory`), so `get_welfare_report`/`get_herd_status` begin to
  publish `bcsTrend` for a previously untracked herd.
- A `hoof_trim` session records the `foot_trim` care task (+1 health once/day)
  and completes its anchor order.
- A targeted `drench` writes the treatment (+48-tick withdrawal), raises
  `healthPct` and clears `parasiteProgramme.fecEpg`.
- None of these update `conditionScore` directly; that stays the tick's job
  through `conditionDrift`.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `track_condition` start/stop works | Yes | `source-verified` |
| `bodyConditionScore` has live callers | Yes (tick helpers, `livestock.ts` re-export) | `source-verified` |
| `bcsTrend` has live callers | Yes (status, welfare, track_condition, projection) | `source-verified` |
| `conditionDrift` has a live caller | Yes (`updateLivestock` on the daily tick) | `source-verified` |
| `feedHazardTrigger` has a live caller | Yes (via `feedHazardLotNotice` ← `advanceHerdForTick`) | `source-verified` |
| History bounded at 14 | Yes | `source-verified` |
| Condition reaches sale value | Yes | `source-verified` |
| Condition reaches welfare | **No** (HWD-09) | `source-verified` |
| Weight/condition reach growth | Partially — unweighed baseline + reserve-driven gain | `source-verified` |
| Session visibly moves condition trend | Yes for weigh (BCS append), no for trim/drench direct | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-07 (Low), HWD-09 (Low).
