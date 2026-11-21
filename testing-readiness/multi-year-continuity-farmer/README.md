# Multi-year continuity farmer — analysis (2–3 year horizon)

**Analysis-only audit.** No source, rules, golden files, fixtures, or `lat.md/` files were modified. Nothing was committed. All proposed fixes are prose only.

## Scope

Test what breaks when a farm runs beyond one 365-day crop year: carried-over work orders, aging stored quality, perennial bearing, certification/lease renewal cycles, upkeep debt, and stewardship reporting. Seven continuity areas are assessed, following sections 1–5 of `testing_prompts/05-multi-year-continuity-farmer.md`.

Out of scope (per the prompt): the farmer's home life and post-death succession. Horizon constants (`DAYS_PER_CROP_YEAR = 365`) and scoring were not changed or proposed to be changed to simplify the test.

## Seed, method, grounding

- **Seed:** `1`, provider-free throughout. No live model provider was called.
- **Docs read in full:** every non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus the root `README.md`. Focus docs: `season-workflows`, `scheduler`, `crop-operations`, `crops`, `compliance-trade`, `land-water`, `machinery-labor`, `runner-scripts`, `persistence`, `provenance-integrity`. `lat search` was unavailable (no API key); direct reads and `lat`-style symbol tracing were used.
- **Cross-relevance read:** `agent-readiness-v2/README.md`; `agent-readiness-v2/{perennial-orchard-vineyard-farmer,certified-organic-ecosystem-farmer,land-expansion-leasing-farmer,pure-tenant-farmer,risk-first-insurance-farmer}/findings-and-fixes.md`; `agent-readiness/findings-and-fixes.md`; `agent-readiness/implementation-status.md`.
- **Reality check:** every symbol in prompt section 4 was opened and traced to an exact file/symbol/line (see per-area docs).
- **Runtime evidence:** provider-free probes were placed under `/tmp/opencode/multi-year-continuity-farmer/` and run with `bun` (v1.4.4 at `/workspace/.tools/bun`). Probes: engine-level `probe-engine.ts`, 2-year facade tick loop `probe-multiyear-engine.ts`, `runScriptedFarmYears` for 1 and 2 years `probe-scripted.ts`, `probe-stewardship.ts`. Probe commands are listed below.

### Runtime evidence actually captured

| Probe | Result |
|---|---|
| `runScriptedFarmYears('1', 1)` | `completedYears:1`, `ticks:1460`, `finalHash 1d900fba…`, rent 900,000c, debt 0, 1 sold crop lot |
| `runScriptedFarmYears('1', 2)` | `completedYears:2`, `cropYears:[corn_early, soybean]`, `ticks:2920`, `finalHash 5019df32…`, rent 1,800,000c, debt 2,147,153c, 2 sold crop lots, crop revenue 1,180,050c |
| 2-year no-op facade tick loop | tick 1460 → `yearIndex:1 day:1`; tick 2920 → `yearIndex:2 day:1`; state hash stable on recompute |
| `clockAtTick(1460/2920)` | `(1,1,morning)` / `(2,1,morning)` — no day-365 off-by-one in absolute-day math |
| `pausedDays` @day350→day1(next year) | `10 → 0` — pause age **resets** at the boundary |
| `overdueDays` @day350→day1(next year) | `10 → 0` — overdue age **resets** |
| `upkeepTimeWeightedDebtPoints` @day365→day1 | `30 → 0` — time-weighted debt age **resets** |
| `advanceStoredCropQuality` y0 d350→y1 d10 | `lossPct 0.0417 → 0.1010` — **continuous** (guarded) |
| `certificationDaysRemaining` organic y0→y3 | `1095 → 730 → 365 → 0`, certified at year 3 — **continuous** |
| `missedNoticeRecurrenceDay(365)` | `550` — outside the crop year |
| `perennialBlockFactor` y0→y5 | `0.6 → 1.029` (age advances); yield history capped at 4 |
| seed-1 climate regimes y0/y1/y2 | `neutral / neutral / wet`; daily weather for day 1 identical in y0/y1 |

**Transient condition:** the first CLI attempts failed with a Bun parse error from a duplicate `const housing` in `src/farmbench/tools/livestock/registry-livestock-sales.ts` while the file was being edited concurrently. Per operator instruction the edit was not touched; after the external edit resolved, the 2-year CLI run and all `runScriptedFarmYears` probes succeeded. All outputs above are real captures; nothing is fabricated.

## Verdict table per continuity area

| Area | Verdict | One-line evidence |
|---|---|---|
| Clock / year rollover | **Guarded** (weather-year sub-item Partial) | tick 1460→(1,1), 2920→(2,1); `absoluteRunDay` consistent; daily weather keyed only by crop-year day |
| Work-order carry-over | **Unguarded** | pause/overdue ages clamp to 0 across the boundary |
| Stored quality | **Guarded** | `yearIndex*365+day` ordinal; continuous loss across years |
| Perennials | **Guarded** (continuity) / Partial (playability) | year-indexed age + bounded history; bearing ages 3–5 yrs |
| Certification / programs | **Partial** | ordinal math correct; transitional helper dead; FSA spot-check/stacking gaps |
| Leases / debt | **Partial** (upkeep sub-item Unguarded) | rent/debt carry forward; notice recurrence 550; deadline year stamps current; upkeep age resets |
| Persistence | **Guarded** | snapshot/archive hashes stable and recomputed; rent/debt carry forward |

## Summary

Clock/calendar rollover, absolute-day arithmetic, stored-quality aging, perennial state advancement, certification ordinals, debt/rent carry-forward, and the persistence hash chain all held in the 2-year seed-1 probes. The clearest genuine multi-year defects are **crop-year-day age arithmetic for work-order carry-over and time-weighted upkeep debt** (both reset to zero at the year boundary), with additional partial gaps in lease notice recurrence/deadline year-stamping, year-aware certification reachability, FSA spot-check retesting, and a stewardship report that has no explicit lease/debt/upkeep fields.

Note on current-tree drift vs the audits: the current tree now contains `autoResumeDecision` callers, an `organic_transitional` definition/helper, a perennial factor clamp of `1.2`, and a working scripted grain sale (`soldCropLots 2/2`) — several v2 audit statements (e.g. "no caller", "grain-sale fix absent", "`Math.min(1,…)`") are stale. Findings below are based on the code as traced, not on those older statements.

## Documents

- `clock-year-rollover.md`
- `work-order-carry-over.md`
- `stored-quality.md`
- `perennials.md`
- `certification-programs.md`
- `leases-debt.md`
- `persistence.md`
- `findings-and-fixes.md`
