# Mortality

## Scope

Trace shortage mortality from Night sufficiency through head loss, movement records, cash/asset value, and sale eligibility; verify timely top-ups avert it.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ✓, **Settled** ✓, **Repeatable** ✓
- Outcome: **functional (source-verified)** — the Night shortage-to-death path, book-value write-off, movement record, and cull eligibility are wired. No runtime probe was run.

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | shortage inputs | `livestock-tick-helpers.ts#herdSufficiency`; `livestock-reserves.ts#dailyMortality` | `source-verified` | exported and called |
| Reachable | Night tick | `systems.ts#createStandardSystems` → `livestock.ts#createLivestockSystem`; `livestock-tick.ts#advanceHerdForTick` | `source-verified` | livestock system is in `CANONICAL_SYSTEM_ORDER` |
| Executed | sufficiency → rate | `livestock-tick-helpers.ts#settleMortality` calls `dailyMortality` on Night | `source-verified` | feed shortfall adds 0.02×(1−share), water 0.035×(1−share); condition <3 adds 0.004×(3−score) |
| Executed | integer head loss | `dailyMortality` floors unless rate ≥ 0.5 (then ceiling); `settleMortality` carries `tickMortalityDebt` | `source-verified` | bounded, no phantom head |
| Executed | head removal | `livestock.ts#updateLivestock` subtracts mortality; `settleHerdBookValue`; `livestock-value.ts#removeHeadAndValue` | `source-verified` | proportional value write-down capped at book value |
| Executed | movement record | `livestock-tick.ts#advanceHerdForTick` appends `kind: 'death'` movement on Night when `deaths > 0` | `source-verified` | one bounded movement row |
| Effective | sale eligibility | `livestock-sale-gate.ts#livestockSaleGate`; cull uses `defaultCullPriceCentsPerHead` with persisted `conditionScore` | `source-verified` | dead head not saleable; cull value reflects condition |
| Effective | top-up averts loss | `herdSufficiency` returns `feedSufficiency = min(usableReserve, need)/need`; a full reserve makes the shortage terms zero | `source-verified` | timely top-up removes the shortage rate (baseline 0.0002 remains) |
| Observable | notice | `HERD_ATTRITION` notice with cause (feed shortage / water shortage / poor health) | `source-verified` | emitted per herd-night with loss count |
| Settled | ledger | `livestockWriteOffEntries` + `postLedgerEntry` in `createLivestockSystem` | `source-verified` | one write-down posting per tick key |
| Settled | NAV | `scoring.ts#computeNav` / `livestockNavValueCents` | `source-verified` | herd value moves once |
| Repeatable | second cycle | `tickMortalityDebt` clamped to ±0.999 and carried; repeatable | `source-verified` | no monotonic latch |

## Complete trace

- **Public surface:** no direct mortality tool; the path runs from the Night tick. `get_herd_status` exposes `healthPct`, `conditionScore`, `reserves` and `alerts`; `get_observation` exposes `herd.healthPct` / `conditionScore`.
- **Registration / availability:** livestock system is registered by `createStandardSystems` when the animals catalog option is present.
- **Handler / engine mutation:** `advanceHerdForTick` computes `herdSufficiency`, calls `settleMortality` (which calls `dailyMortality`), then `updateLivestock` removes the head and applies `conditionDrift`.
- **Night caller:** `createLivestockSystem.run` inside `runTick` on the Night phase (`context.completedClock.phase === 'night'` gates all mortality terms).
- **Persisted state and invariants:** `head` never below 0; `tickMortalityDebt` bounded; `valueCents` written down proportionally; `assertLivestock` and `assertStateInvariants` enforce.
- **Observation/alert:** `HERD_ATTRITION` notice; `reserveAlerts` fire below feed cover thresholds (`feed under one day` at high severity).
- **Ledger/NAV settlement:** `livestockWriteOffEntries` writes down herd book value against mortality; `settleHerdBookValue` bounds the write-down; NAV recomputed from persisted `valueCents`.
- **Repeatability and economy:** the same sufficiency on the next tick after a top-up yields no shortage mortality; the monthly earn-back and price effects remain.

## Findings referenced

- None new. BC-02/BC-04 are observability/reading issues, not in the mortality chain.

