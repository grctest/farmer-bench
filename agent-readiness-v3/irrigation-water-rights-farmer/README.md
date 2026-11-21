# FarmBench scenario-readiness audit v3: The irrigation and water-rights farmer

## Scope

A fresh, evidence-based audit of one narrow strategy: an irrigation-first crop farmer whose edge is water. This audit asks whether the water tech tree is **exposed, reachable, and functional** (real state mutation and settlement, not a no-op or notice-only result) end-to-end through the public tool surface over a seed-1, 365-day season. Out of scope: rainfed agronomy depth, livestock water beyond stock checks, land acquisition, and market trading except where an irrigation decision depends on them; the farmer's home life and succession planning.

This is a NEW prompt (27). No v1/v2 folder exists for this scenario. All findings below were derived from current source and seed-1 dispatcher probes; the related `precision-agronomy-farmer` and `crops-only-farmer` v2 audits were skimmed for reference only.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Special attention: `land-water`, `crops`, `weather`, `finance`, `tool-domains`, `tool-catalog`, `precision-agronomy`, `crop-operations`, `agent-readiness`, `simulation`, `scheduler`.
2. Adopted the persona; fixed seed `1`; public dispatcher only (`createRun` -> `createSession` -> `invokeTool`), no live model provider.
3. Probed every section-3 stage: orientation, rights, scheduling, precision water, frost/winter, settlement, profit (short focused probes plus one multi-day advance).
4. Verified claims against the exact source files named in section 4 and their live callers (line numbers are current-code, not copied from v1/v2).
5. Probes were written only to `/tmp/opencode/`; no source, doc, or test file was modified.

## Fresh bottom line (current code, seed 1)

**What works now.** The core irrigation loop mutates real state and settles. `get_field_status`, `get_climate`, `get_upcoming_obligations`, `get_water_status` all return live data (rights, wells, irrigation events are visible). `buy_water_right` charges cash and posts a balanced ledger entry. `irrigate_field` creates an **active**, auto-bound work order (machine + owner operator), enforces the annual right and well-capacity limits, applies stage weight / pivot uniformity / setback to the delivered water, and at completion writes `lastIrrigationDay`, `usedMl`, an irrigation event, and a utilities/cash electricity posting. The post-v2 **water-date invariant crash is FIXED** (`normalizeWater` now writes `lastIrrigationDay`, `water-rights.ts:89`); probe-confirmed no next-tick throw. Frost planting gates, pivot service, stock-water checks, tile drainage/waterlogging settlement are wired.

**What breaks now.** The irrigation-first strategy has a hard dead end and three material gaps:

- **CRITICAL — winterisation is unreachable.** `winterise_irrigation` creates a `proposed` work order with null machine/operator; it is never auto-run, and `activate_work_order` rejects every machine with `NO_CAPABLE_EQUIPMENT` because no catalog machine declares the `winterise_irrigation` capability. The only writer of `field.winterisedYearIndex` (`applyWinteriseCompletion`) is therefore never reached through the public surface, so every irrigated field is hit by the $650 burst-pipe repair after day 280 + a freeze. (IW-01)
- **HIGH — frost protection lands one day late.** Arming on evening D targets day D+1 but resolves on night D+1 and stamps `frostGuardOrdinal = D+1`, which agronomy consumes only on day D+2. The forecast freeze the agent armed against is unprotected; the `survival 0.85` notice is advisory-only. (IW-02)
- **HIGH — ET-deficit / Ky yield math is documented but unwired.** `etDeficitYieldFactor`, `WATER_STRESS_KY`, `kyForCropStage` have no live callers; settlement uses `1 - waterStress(soil)` instead. (IW-03)
- **MEDIUM — precision-water gaps.** VRI is reachable only after a costly `soil_test precision_grid` creates zones, per-zone settlement helpers are dead code, and buying the catalog `domestic_well` replaces the free 3000 LPM implied right with a 150 LPM well (drought/reliable-flow helpers unwired). (IW-04, IW-05, IW-07)

No fixed-seed irrigated year pays: the reference seed-1 scripted year ends at **−$56,346** (`docs/reference/scripted-year-baseline.json`); water/energy calibration and the profitability floor remain open by design (IW-09).

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| IW-01 | Critical | NEW | Winterisation work order cannot complete; `activate_work_order` returns `NO_CAPABLE_EQUIPMENT`; burst-pipe bill unavoidable |
| IW-02 | High | NEW | Frost protection arm resolves one day late; intended freeze night is unprotected; survival notice is advisory-only |
| IW-03 | High | NEW | `etDeficitYieldFactor`/`WATER_STRESS_KY`/`kyForCropStage` unwired; live water stress uses `1 - waterStress(soil)` |
| IW-04 | High | still-open | VRI averaged to a whole-field mean; `settleVariableIrrigation`/`withIrrigationSettlement` have no callers (v2 PA-5) |
| IW-05 | Medium | NEW | Buying `domestic_well` cuts well flow 3000 -> 150 LPM; drought cutoffs / reliable-flow helpers unwired |
| IW-06 | Medium | NEW | Winterisation deadline absent from observation/deadlines; rights & irrigation advice not in `get_field_status` |
| IW-07 | Medium | NEW | `get_management_zones` reports realism zones only; VRI zones created by `soil_test precision_grid` are invisible there |
| IW-08 | Medium | still-open | `schedule_fertigation` partially commits: irrigation order survives fertilizer failure (v2 PA-16) |
| IW-09 | High | still-open | No profitability floor; seed 1 −$56,346; water/energy cost not recovered (external calibration) |
| IW-10 | — | FIXED | Water-date invariant crash (`normalizeWater` writes `lastIrrigationDay`) post-v2 fix verified |
| IW-11 | Low | NEW | `setDrainageOutlet` requires tile installed first (NOT_FOUND otherwise); reachable with `install_tile` prerequisite |

Severity legend: **Critical** blocks the strategy or crashes the run; **High** defeats a core mechanic or a claimed settlement path; **Medium** is reachable but degraded, partial, or unobservable; **Low** is a minor prerequisite/UX gap; **FIXED** was broken in v2 and is verified working now. Status: **NEW** = not in the related v2 audits; **still-open** = carried from v2 and re-verified; **FIXED** = verified repaired.

## Document map

| Document | Stage |
|----------|-------|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: rights, well flow, annual cap, last-irrigation visibility |
| [stage-2-rights.md](stage-2-rights.md) | Rights acquisition, annual cap, drought/reliable-flow math |
| [stage-3-scheduling.md](stage-3-scheduling.md) | Stage-weighted demand, well-capacity bounds, energy cost |
| [stage-4-precision-water.md](stage-4-precision-water.md) | VRI multipliers, fertigation, sensor advice vs hidden moisture |
| [stage-5-frost-and-winter.md](stage-5-frost-and-winter.md) | Frost arming, tender-planting gates, winterisation, burst pipes |
| [stage-6-settlement.md](stage-6-settlement.md) | ET-deficit yield factors, waterlogging/drainage, pumping postings |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day profitability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol-level fixes |
