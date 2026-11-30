# maintenance-shop farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD). Since the prior audit's `b22a8a34`, commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0` and `b170effb` landed. All 10 deliverables here were fully rewritten from direct `src/` and `lat.md/` reads; prior audit text is retained only as **historical** lead material. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

**Technical support:** Parts ordering, maintenance scheduling, repair jobs, wear/breakdown passes and the real service Night caller are source-supported. Three narrower gaps remain: event damage writes `condition: 0` without recomputing resale (MSH-12), standard-ruleset upkeep debt is undisclosed (MSH-06), and shop bay hours are a fixed constant with no upgrade seam (MSH-08).

**Economic viability:** Not verifiable from source alone. A named `v6-maintenance-shop-farmer` lane now exists in `V6_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:63`, spread at `runner/lifecycle-drivers-environmental.ts:1746`), so the prior "no lane" finding (MSH-10) is **RESOLVED**. However that lane is explicitly `proxy: true`, injects a fixed-value `CF-PERSONA-LOT` corn lot, runs only `end_phase`, and uses a 90-day horizon (`persona-lanes.ts:20,131,146`); it does not exercise scheduled-service-versus-reactive-repair or measure grounded days. Neither seed 1 nor the generic reference establishes uptime-per-dollar profitability, and no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run (no operator authorization). Source-derived arithmetic can establish a defect or an impossibility; it cannot establish dispatcher success.

## Scope

Preventive maintenance and priced repair jobs under a throughput-limited shop. Out of scope: machine trading, custom-work sales, crop work planning and marketing (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Parts | Fully functional by source | [stage-2-parts.md](stage-2-parts.md) |
| 3 | Scheduling | Fully functional by source | [stage-3-scheduling.md](stage-3-scheduling.md) |
| 4 | Repair jobs | Partially functional | [stage-4-repair-jobs.md](stage-4-repair-jobs.md) |
| 5 | Breakdown avoidance | Fully functional by source | [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) |
| 6 | Value effects | Partially functional | [stage-6-value-effects.md](stage-6-value-effects.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **MSH-12 (Medium):** event damage writes `condition: 0` at `src/farmbench/engine/events.ts:706` without `withRecomputedResale`, while scoring reads stored resale basis, so a damaged machine keeps pre-damage NAV.
2. **MSH-06 (Medium):** `get_upkeep` gates `debtByCategory`/`debtVsClean` on `rulesetId === 'realism_v1'` (`src/farmbench/tools/registry/finance.ts:696`), hiding upkeep debt under the default ruleset.
3. **MSH-08 (Low):** `DEFAULT_SHOP_BAY_HOURS = 16` (`src/farmbench/engine/shop.ts:35`, used at `:253`) is a fixed constant with no persisted field or upgrade tool.

## Now-fixed / re-verified items

- **MSH-10 — RESOLVED (source-verified).** The prior "no shop lane" high finding no longer reproduces: `REAL_TOOL_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:41,63`) contains `v6-maintenance-shop-farmer` and is spread into `V6_PERSONA_LENSES` at `runner/lifecycle-drivers-environmental.ts:1746`; `runV6PersonaCounterfactuals` (`runner/scenario-library.ts:847-853`) loops the ids with `gateDirectValueLaneSeams()` at `:850`. It remains a `proxy:true` 90-day synthetic-lot lane, so it resolves the missing-lane gap but does not price the persona decision.
- **MSH-13 — RESOLVED (source-verified).** Prompt-cited symbols are live: `repairQuoteCents` (`engine/machinery.ts:855` region), `applyMachineOdometer`/`applyMachineLayUp` and `MACHINE_LAY_UP_NOTICE` in `engine/machinery-system.ts`.
- **MSH-05 — CLOSED (source-verified).** `maintenanceDue` in `engine/shop.ts` exposes `hoursUntilService`/`dueInHours`.
- **Service Night wiring / resale recompute / breakdown helpers — FIXED (source-verified).** `createMachinerySystem` calls the service path; `withRecomputedResale` has live callers in `crop-completion-harvest.ts`, `infrastructure-assets.ts`, `machinery-system.ts` and machinery configure; `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` are live in `engine/machinery.ts`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: MSH-10 — no fixed-seed shop lane (High); MSH-13 — absent symbols; MSH-05 — maintenanceDue hours. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
