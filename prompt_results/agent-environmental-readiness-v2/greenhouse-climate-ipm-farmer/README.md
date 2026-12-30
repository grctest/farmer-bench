# Prompt: The greenhouse-climate-ipm farmer

Audit report for `prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`, re-derived from the current `src/` and `lat.md/` tree with fixed-seed (seed 1) dispatcher probes on 2026-12-28.

## Verdict

**Ready — the protected-cultivation climate seam runs a full 365-day season end to end.**

- Technical support: every cited `src/...#symbol` anchor resolves and the seam is genuinely wired (`enableGreenhouseClimate` → `setGreenhouseClimate` → `advanceGreenhouseNight` → `greenhouseSettlementDiseaseFactor` → `fieldPestQuality`). Mode state, humidity drift, energy postings, scouting, releases, quality defects and cover-share scaling are real.
- Runtime support: `runtime-probed` on seed 1 plus the implementation regression tests. All eight findings (F1–F8) were fixed at their root cause; the previously blocking Night clock freeze is gone, an unpaid Night bill falls back to `closed`, weather sources are unified, the mode-scaled energy rate is observable, sticky-card pressure spans the achievable degree-hour range, short-cash scouting fails closed, release windows agree with the field record, and the climate disease penalty scales by `protectedCoverShare`.
- Economic result: a climate-enabled greenhouse now advances past the first Night and can settle a 365-day season.

See the **Implementation status** table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) for the fix-to-test mapping.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol and logic read in the current tree plus matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher/engine probes, outputs in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-mode-changes.md](02-mode-changes.md)
- [03-night-integration.md](03-night-integration.md)
- [04-scouting-and-release.md](04-scouting-and-release.md)
- [05-heat-carry.md](05-heat-carry.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | Build/enable a greenhouse, inspect status + observation, look for mode/humidity/fault/energy rate | `probes/probe-orientation.seed1.out` |
| `probes/probe-mode-night.seed1.ts` | 1 | Mode change, forged arguments, Night energy posting, status at night | `probes/probe-mode-night.seed1.out` |
| `probes/probe-night-clock-stall.seed1.ts` | 1 | Clock progression with/without the climate seam | `probes/probe-night-clock-stall.seed1.out` |
| `probes/probe-night-integration.seed1.ts` | 1 | 365-day humidity recurrence per mode/year, 78% threshold, weather-source mismatch | `probes/probe-night-integration.seed1.out` |
| `probes/probe-scouting-release.seed1.ts` | 1 | Sticky-card scout cost/cadence, release cost, duplicate/incompatible/cap refusals, pest alert | `probes/probe-scouting-release.seed1.out` |
| `probes/probe-sticky-distribution.seed1.ts` | 1 | Reachability of the sticky-card alert threshold over a 365-day scan | `probes/probe-sticky-distribution.seed1.out` |
| `probes/probe-heat-carry.seed1.ts` | 1 | Heat degree-hours → settlement disease factor → crop quality | `probes/probe-heat-carry.seed1.out` |
| `probes/probe-short-cash.seed1.ts` | 1 | Unpaid Night climate energy fails open | `probes/probe-short-cash.seed1.out` |

## Stage outcomes

Pre-fix audit outcomes (all findings below are now implemented and verified — see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)):

| Stage | Exposed | Reachable | Executed | Effective | Settled | Observable |
|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | yes | partial (no energy rate) | n/a | yes (mode/humidity/fault, not rate) |
| 2 Mode changes | yes | yes | yes | **clock freezes after Night** | yes once | yes |
| 3 Night integration | yes | yes | yes | humidity/weather blend real; **loop stalls** | yes once | yes |
| 4 Scouting & release | yes | yes | yes | yes | yes | yes (alert threshold is tail-only) |
| 5 Heat carry | yes | yes | yes | yes but capped ≤1.25% bump | yes | yes |

## One-line findings (pre-fix audit, all fixed)

| # | Severity | Finding |
|---|---|---|
| 1 | High | `runNightAutomations` rewrites the clock to the completed Night when a protected structure exists; climate-enabled greenhouses never post `Protected-structure energy`, so the clock freezes at Night and re-charges every `end_phase` |
| 2 | High | Unpaid Night climate energy fails open: mode/humidity continue without payment and no forced cheaper mode |
| 3 | Medium | Night drift reads regime-aware `weatherForStateRead` while disease/energy helpers read raw `dailyWeather` (365/365 days differ on seed 1) |
| 4 | Medium | Orientation has no mode-scaled energy rate; `get_protected_structure_status` shows the stale flat 900¢/night rate |
| 5 | Medium | Sticky-card alert threshold (20) sits at the extreme tail of the count distribution (mean ~10, max 21) |
| 6 | Low | Short-cash scouting still returns OK and labels the notice as “greenhouse energy” |
| 7 | Low | A greenhouse release also creates a field-level release with a different persistence window |
| 8 | Low | 1-acre greenhouse climate disease penalty applies to the whole field, ignoring `protectedCoverShare` |

## Method

- Read the required docs only: `README.md`, `lat.md/crops.md` (`Greenhouse climate and IPM`, `Crop development`), `lat.md/weather.md` (`Daily weather`, `Field weather`), `lat.md/precision-agronomy.md` (`Beneficial insects`), `lat.md/tool-catalog.md` (`Crop and animal expansion`). No `plans/`, `deferred/`, `lat.md/tests/**` or `.cache` content was read.
- Verified every prompt-cited `src/...#symbol` anchor and every cited `lat.md` heading (`verification.md`).
- Ran fixed-seed (1) dispatcher probes on the affected paths; runtime claims cite stored outputs in `probes/`.
- No source file, catalog, config, test or `lat.md` file was modified.

