# Body-condition and reserve farmer — agentic readiness audit (v4)

## Scope

One narrow strategy: a condition watcher whose edge is early warning — scoring body condition, trending direction, projecting feed/water cover, topping up before freezes, and intervening before mortality tiers bite. It does not formulate rations, breed, run health programmes, or set price strategy. Home life and succession are out of scope. The question is whether this condition tech tree works end to end through the public tool surface over a 365-day season.

This is a current-state re-analysis of prompt 66. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/body-condition-reserve-farmer/` is the sole prior audit (seven NEW/still-open findings). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted for post-v3 fixes; every finding was re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all seven findings by opening cited `src/...` files. Current line numbers are used; `buildObservation` has since been split into `src/farmbench/engine/observe-views.ts`.
3. Light fixed-seed probe under `/tmp/opencode` with `./node_modules/.bin/bun`: `get_herd_status` on seed 1 returned `waterReserveL`, `bcsTrend`, `reserves`, and a weather-derived `frozenFraction: 0.43` for the opening herd — directly confirming the F-02 fix. Other findings are **source-verified, runtime not re-probed**. No live model provider was used.

## Fresh bottom line

**Two fixes landed; five findings remain open.** The v3 head-count mis-scaling of reserve cover days (F-01) is FIXED: `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:289-322`) now accepts `head` and computes `feedNeed = input.dailyFeedKg * head` (`:321`) / `waterNeed = input.dailyWaterL * head` (`:322`), and both callers pass `head: herd.head` (`registry-livestock-depth.ts:177`, `foundation.ts:210`). The `get_herd_status` visibility gap (F-02) is FIXED and probe-confirmed: `foundation.ts:190,202-210,248,269-271` now publishes `waterReserveL`, derived `reserves`, `bcsTrend`, and `frozenFraction: waterFreezeFraction(tMinC)` from live weather instead of a hardcoded 0.

Still open: `dailyMortality` is now genuinely callerless (F-03); hunger/thirst tiers remain `realism_v1`-gated (F-04); there is still no reserve/freeze/condition alert in the primary observation's `allAlerts` (F-05), although `care.ts:245-248` now emits `feed_reserve_empty`/`water_reserve_empty` reasons — a partial improvement that still requires care state; zero-head herds still accept top-ups and keep book value (F-06); and vigilance is still weakly rewarded in NAV/sale condition (F-07, advisory/external). No finding is NEW or REGRESSED.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | High | FIXED | Reserve cover days now scaled by `head`; alerts no longer wait for literal zero. |
| F-02 | Medium | FIXED | `get_herd_status` now exposes water reserve, trend, cover, and weather-derived freeze (probe-confirmed). |
| F-03 | Medium | still-open | `dailyMortality` is now fully callerless; live shortage mortality remains a separate inline path. |
| F-04 | Low | still-open | Hunger/thirst tiers still only under `realism_v1` cohort detail. |
| F-05 | Medium | still-open | No reserve/freeze/condition alert in primary `allAlerts`; care reasons now partly cover empty reserves. |
| F-06 | Low | still-open | Zero-head herds accept top-ups and retain book value. |
| F-07 | Medium | still-open (advisory) | Vigilance weakly rewarded; condition not priced at sale; profitability external-data. |

## Document map

- `01-orientation.md` — stage 1 (`get_herd_status` visibility; F-02 FIXED).
- `02-scoring.md` — stage 2 (BCS and direction trends).
- `03-reserves.md` — stage 3 (cover, quality, nominal value; F-01/F-02 FIXED).
- `04-shortage-tiers.md` — stage 4 (allocation, tiers, freeze, drift; F-04).
- `05-mortality.md` — stage 5 (daily mortality and top-up aversion; F-03).
- `06-recovery.md` — stage 6 (reserve rebuilding, cover, rebound; F-05/F-06).
- `07-profit.md` — stage 7 (reward vs cosmetic monitoring; F-07).
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **High** — breaks the core edge; the agent's primary decision signal is wrong.
- **Medium** — material gap or misleading state; workaround needs non-obvious tool knowledge.
- **Low** — calibration, gating, or hygiene issue with limited day-to-day impact.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix; `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.
