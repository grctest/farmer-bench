# Findings and fixes — body-condition and reserve farmer (v4)

All seven v3 findings were re-verified against current source. **Two fixes landed (F-01, F-02); five remain still-open.** No finding is NEW or REGRESSED. The F-02 fix was confirmed by a fixed-seed probe; other items are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| F-01 | High | FIXED | `src/farmbench/engine/livestock-reserves.ts:289-322`; callers `registry-livestock-depth.ts:177`, `foundation.ts:210` |
| F-02 | Medium | FIXED (probe-confirmed) | `src/farmbench/tools/registry/foundation.ts:190,202-210,248,269-271` |
| F-03 | Medium | still-open | `src/farmbench/engine/livestock.ts:149-157` (no callers); `livestock-reserves.ts#dailyMortality:188` |
| F-04 | Low | still-open | `src/farmbench/engine/livestock-cohorts.ts#rollupCohortsHungerThirst`; `run-config.ts:171` |
| F-05 | Medium | still-open (partial) | `src/farmbench/engine/observe-views.ts:1757-1784`; `src/farmbench/engine/care.ts:245-248` |
| F-06 | Low | still-open | `src/farmbench/tools/livestock/registry-livestock.ts:469,1156` |
| F-07 | Medium | still-open (advisory) | `src/farmbench/tools/livestock/registry-livestock-depth.ts:94-116` |

## F-01 — High — FIXED — Reserve cover days now scaled by head

**Prior v3 finding.** `manage_livestock action=reserves` divided a herd-total reserve by a per-head daily need, inflating cover ~head-count (500 kg read 4545 days instead of ~76); alerts fired only at literal zero.

**Current evidence.** `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport:289-342` accepts `head` (`:297`), computes `head = input.head === undefined ? 1 : Math.max(0, input.head)` (`:320`), `feedNeed = input.dailyFeedKg * head` (`:321`), `waterNeed = input.dailyWaterL * head` (`:322`), and alerts on `reserveCoverageDays(usable, need) < 1` (`:326-330`). Both callers pass `head: herd.head`: `src/farmbench/tools/livestock/registry-livestock-depth.ts:177` and `src/farmbench/tools/registry/foundation.ts:210`. A new `reserveCoverageDaysForHerd(reserve, perHead, head)` helper (`:280-286`) corroborates the intended scaling.

**Fix.** None needed; preserve the `head` argument in both callers.

## F-02 — Medium — FIXED (probe-confirmed) — `get_herd_status` visibility

**Prior v3 finding.** Status hid water reserve, trend, and cover; froze water hardcoded to 0 on a sub-zero day.

**Current evidence.** `src/farmbench/tools/registry/foundation.ts#herdStatus:185-274` now includes `waterReserveL` (`:190,269`), `reserves` from `reserveQualityReport` (`:202-211,270`), `bcsTrend` (`:271`), and `frozenFraction: waterFreezeFraction(tMinC)` with `tMinC` from `dailyWeather` (`:194-201,248`). Probe: opening herd reported `frozenFraction:0.43`, `hasWater:true`, `hasTrend:true`, `hasReserves:true`.

**Fix.** None needed.

## F-03 — Medium — still-open — `dailyMortality` dead; live rate is a separate path

**Evidence.** `src/farmbench/engine/livestock-reserves.ts#dailyMortality:188` retains its causes/condition/thermal/age model but has no live caller; its former caller `src/farmbench/engine/livestock.ts#mortalityCheck:149-157` now has **zero** callers (repository symbol search). The live nightly penalty is computed inline in `src/farmbench/engine/livestock-tick.ts:940-949,1034`. `lat.md/nutrient-herd-detail.md#Reserves and mortality` still describes the unwired helper.

**Fix.** Route the live path through `dailyMortality(...).headLost` and delete the stale note, or correct the doc and add a parity test between the inline rate and `dailyMortality`.

## F-04 — Low — still-open — Hunger/thirst tiers gated behind `realism_v1`

**Evidence.** `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares:424`, `#hungerTierForShare:331`, `#thirstTierForShare:341`, `#rollupCohortsHungerThirst:564` are reached only from `src/farmbench/engine/livestock-cohorts.ts`, which standard runs select only under `realism_v1` detail (`src/farmbench/engine/run-config.ts:171`). No standard-run worst-tier/affected-head projection was added.

**Fix.** Derive worst hunger/thirst tier and affected-head count in `herdStatus` for herd-detail runs, or document the gate and add a standard-run feed/water-share alert.

## F-05 — Medium — still-open (partial) — No reserve/freeze/condition alert in primary observation

**Evidence.** `src/farmbench/engine/observe-views.ts#buildObservation` `allAlerts` (`:1757-1784`) still has no `reserveAlerts`; only `forageAlerts` (`:1776`) is reserve-adjacent. Partial improvement: `src/farmbench/engine/care.ts:245-248` pushes `feed_reserve_empty`/`water_reserve_empty` care reasons, but this still depends on care state and does not warn on falling BCS or frozen water from weather.

**Fix.** Add `reserveAlerts(state)` (feed under N days, water frozen, falling condition via `reserveQualityReport`/`bcsTrend`) and spread it into `allAlerts`.

## F-06 — Low — still-open — Dead herds accept top-ups, keep book value

**Evidence.** `src/farmbench/tools/livestock/registry-livestock.ts:469` (feed) and `:1156` (water) add to herd reserves with no `head <= 0` guard; no `DEAD_HERD` code or `head===0 ⇒ valueCents===0` invariant was found in `invariants-livestock.ts`.

**Fix.** Reject top-ups with `DEAD_HERD` when `head <= 0`; post a death notice and zero/remove the herd; add the invariant.

## F-07 — Medium — still-open (advisory/external) — Vigilance weakly rewarded

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead:94-116` prices on weight only; `src/farmbench/engine/livestock-depth.ts#contractQualityGrade` is not wired to auction settlement; no per-herd profit attribution. `docs/reference/scripted-year-baseline.json` seed 1 remains unprofitable; calibration is external-data per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix.** Add a BCS/condition multiplier to sale pricing, a herd profit-attribution view, and a reviewed fixed-seed reference run. Do not invent constants.

## v3 findings now closed by applied fixes

- **F-01 FIXED** — `reserveQualityReport` now takes `head` and both callers pass `herd.head`; the head-count mis-scaling is gone.
- **F-02 FIXED (probe-confirmed)** — `get_herd_status` now publishes `waterReserveL`, `reserves`, `bcsTrend`, and weather-derived `frozenFraction`.

No other v3 finding for this scenario was closed. The V3 findings remediation pass (CHANGELOG.md; `lat.md/agent-readiness.md#V3 findings remediation`) did not touch reserve-cover scaling, herd-status visibility, the mortality helper, hunger/thirst gating, reserve alerts, dead-herd top-ups, or condition-linked pricing.

## Verification limits

One fixed-seed probe confirmed F-02. All other findings are **source-verified, runtime not re-probed**; the neglect/recovery and full-season NAV probes from v3 were not re-run. No live model provider was used.
