# maintenance-shop farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Tool exposure, parts ordering, maintenance scheduling, repair jobs, wear/breakdown passes and the real service Night caller are source-supported. Gaps are narrower: stationary shop bay capacity, a default-ruleset upkeep-debt disclosure gap, and event damage that writes condition without recomputing resale.

Economic viability: Not verifiable from source alone. No fixed-seed preventive-vs-reactive shop lane exists in `V6_PERSONA_LENSES`; no run was executed. Neither seed 1 nor the generic reference establishes uptime-per-dollar profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Preventive maintenance and priced repair jobs under a throughput-limited shop. Out of scope: machine trading, custom-work sales, crop work planning and marketing (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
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

1. **MSH-10 (High, design):** no fixed-seed preventive-vs-reactive shop counterfactual; `V6_PERSONA_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`) has no shop entry and the committed reference leaves seed 1 unprofitable.
2. **MSH-12 (Medium):** event damage writes `condition: 0` without `withRecomputedResale` (`src/farmbench/engine/events.ts:519`), while scoring reads the stored resale basis, so NAV can keep pre-damage value.
3. **MSH-06 (Medium):** `get_upkeep` exposes `debtByCategory`/`debtVsClean` only when `rulesetId === 'realism_v1'` (`src/farmbench/tools/registry/finance.ts:682`), hiding upkeep debt under the default ruleset.
4. **MSH-08 (Low):** `DEFAULT_SHOP_BAY_HOURS = 16` (`src/farmbench/engine/shop.ts:35`) is a fixed constant with no state field or upgrade tool, capping throughput for the whole season.

## Now-fixed / re-verified items

- **MSH-13 — RESOLVED (re-verified, source-verified).** The stale claim that prompt-cited symbols are absent is false in current source: `repairQuoteCents` is live at `src/farmbench/engine/machinery.ts:855` (added at `ba031bc6`, 2026-11-10), `applyMachineOdometer`/`applyMachineLayUp` are real private functions at `src/farmbench/engine/machinery-system.ts:1501,1582` with callers at `:525-526`, and `MACHINE_LAY_UP_NOTICE` is at `:1499`. Residual documentation drift is path-only, not a dead helper.
- **Service Night wiring — FIXED (re-verified, source-verified).** `createMachinerySystem` calls the service path and `machineMaintenanceCostCents` (`machinery-system.ts:1808`); cash failure and returned-to-service state are live.
- **Resale recompute — EXPANDED (re-verified, source-verified).** `withRecomputedResale` (`machinery.ts:453`) now has callers in `crop-completion.ts:2486`, `infrastructure-assets.ts:897`, cold-exposure logic (`machinery-system.ts:1739`) and `machinery-configure.ts:558`; the event-damage seam MSH-12 remains the exception.
- **Breakdown helpers — FIXED (re-verified, source-verified).** `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` are live at `machinery.ts:232,266,340,578`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
