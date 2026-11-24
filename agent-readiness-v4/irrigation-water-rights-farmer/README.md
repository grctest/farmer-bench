# Irrigation and water-rights farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a water-first agent — rights, stage-weighted scheduling, per-zone VRI/fertigation, frost protection and winterisation — can run a coherent 365-day season through FarmBench's public tool surface. This is prompt 27 (no v1/v2 folder); v3 was consulted and its findings re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/27-irrigation-water-rights-farmer.md` §3 — orientation, rights, scheduling, precision water, frost/winter, settlement, profit; water-rights acquisition, well capacity, VRI, fertigation, frost guard, winterisation/burst pipes, ET-deficit yield and energy postings.
- Out of scope: rainfed agronomy depth, livestock water beyond stock checks, land acquisition and market trading except where an irrigation decision depends on them; home life and succession.

## Method

1. Read the prompt in full, the v3 folder, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`/`NEW`/`FIXED` finding and confirmed the current symbol/line (`water-rights.ts`, `water-operations.ts`, `variable-irrigation.ts`, `yield.ts`, `agronomy.ts`, `registry-work-orders.ts`, `registry/water.ts`, `advanced-systems.ts`, `observe-alerts.ts`, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated.

## Fresh bottom line

The v3 irrigation audit's hard dead end and its three material gaps are **all now closed by the post-v3 v3-findings pass** recorded in `lat.md/agent-readiness.md:63-69`. **IW-01 (Critical) FIXED**: `createWinteriseIrrigationWorkOrder` now completes directly through `applyWinteriseCompletion` (`src/farmbench/tools/registry-work-orders.ts:1305-1399`), `winterise_irrigation` is a catalog capability (`src/farmbench/catalog/equipment.ts:16`), a named winterisation deadline with `enablingTool` is published (`src/farmbench/engine/observe-alerts.ts:653-654`), and a `repair_burst_pipe` recovery tool exists (`src/farmbench/tools/registry/infrastructure.ts:364-383`). **IW-02 FIXED**: frost arms now target their own Night (`src/farmbench/engine/water-operations.ts:119-150`), stamp `frostGuardOrdinal`/`frostGuardSurvivalFactor` that same night (`:193-211`), and agronomy consumes both as a real buffer and survival factor (`src/farmbench/engine/agronomy.ts:1001-1023,1167`). **IW-03 FIXED**: `etDeficitYieldFactor` is imported and folded into water quality (`agronomy.ts:92,110-130`). **IW-04 FIXED**: `settleVariableIrrigation`/`withIrrigationSettlement` are called in `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:1000,1074`). Also FIXED: IW-05 (reliable/drought flow and capacity-regression guard, `registry/water.ts:139-152`), IW-07 (zone read unions realism + management zones, `src/farmbench/engine/crop-zones.ts:1057,1095`), IW-08 (fertigation rolls back on fertilizer failure, `src/farmbench/tools/registry/crop-animal-expansion.ts:306-319`), IW-11 (`install_tile` enabling hint, `water-operations.ts:330-334`) and IW-10 (water-date invariant). IW-09 is only PARTIAL at benchmark level: seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally.

Only residuals remain: **IW-06 (Low/Medium)** — the winterisation deadline is now surfaced, but rights/cap/last-irrigation still live only on `get_water_status` rather than `get_field_status`; and **IW-09 residual** — no irrigated-vs-dryland 365-day validity scenario exists. No NEW or REGRESSED defect found.

Verdict: the water tech tree is now source-verified end-to-end reachable and settled; the work is evidence/observability polish rather than a broken mechanic.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IW-01 | Critical | FIXED | Winterisation completes directly; burst bill avoidable; recovery tool exists. |
| IW-02 | High | FIXED | Frost arm resolves same night; survival factor applied to stand quality. |
| IW-03 | High | FIXED | ET-deficit/Ky yield math wired into agronomy water quality. |
| IW-04 | High | FIXED | Per-zone VRI settlement live; no whole-field mean only. |
| IW-09 | High | PARTIAL (benchmark) / still-open | Seed 1 unprofitable, seeds 2–3 profitable; no irrigated-vs-dryland validity scenario. |
| IW-05 | Medium | FIXED | Reliable/drought flow and capacity-regression guard in `buy_water_right`. |
| IW-06 | Medium | FIXED (partial) | Winterisation deadline surfaced; rights/advice still only on `get_water_status`. |
| IW-07 | Medium | FIXED | `get_management_zones` unions realism + management zones. |
| IW-08 | Medium | FIXED | Fertigation no longer partially commits. |
| IW-11 | Low | FIXED | `setDrainageOutlet` returns `enablingTool:'install_tile'`. |
| IW-10 | — | FIXED | Water-date invariant crash (`lastIrrigationDay`) verified present. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Rights, well flow, annual cap, last-irrigation visibility |
| [stage-2-rights.md](stage-2-rights.md) | Rights acquisition, cap, drought/reliable-flow math |
| [stage-3-scheduling.md](stage-3-scheduling.md) | Stage-weighted demand, well bounds, energy cost |
| [stage-4-precision-water.md](stage-4-precision-water.md) | VRI multipliers, fertigation, sensor advice |
| [stage-5-frost-and-winter.md](stage-5-frost-and-winter.md) | Frost arming, tender gates, winterisation, burst pipes |
| [stage-6-settlement.md](stage-6-settlement.md) | ET-deficit factors, waterlogging, pumping postings |
| [stage-7-profit.md](stage-7-profit.md) | Profitable floor and the missing irrigation validity scenario |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — blocks the strategy or crashes the run.
- **High** — defeats a core mechanic or a claimed settlement path.
- **Medium** — reachable but degraded, partial or unobservable.
- **Low** — minor prerequisite/UX gap.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4.
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
