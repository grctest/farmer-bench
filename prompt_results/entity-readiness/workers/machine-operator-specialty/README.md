# Machine operator specialty — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority..

- **Technical support:** Partially functional/strong — specialty mapping, pre-bind machine/cold/fuel/header gates, service discipline and contractor fallback are live; payroll two-phase settlement and runtime proof remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability](stage-01-identity-role-and-reachability.md) | Functional |
| 2 | [Best and worst working conditions and assignment](stage-02-best-and-worst-working-conditions-and-assignment.md) | Functional |
| 3 | [Skill, qualification and training](stage-03-skill-qualification-and-training.md) | Functional |
| 4 | [Scheduling, capacity and fatigue](stage-04-scheduling-capacity-and-fatigue.md) | Partially functional |
| 5 | [Task assignment, review and delegation](stage-05-task-assignment-review-and-delegation.md) | Functional |
| 6 | [Payroll, morale and retention](stage-06-payroll-morale-and-retention.md) | Partially functional |
| 7 | [Safety, PPE and health](stage-07-safety-ppe-and-health.md) | Partially functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-and-autonomy.md) | Partially functional |
| 9 | [Engine hours, service intervals and condition](stage-09-engine-hours-service-intervals-and-condition.md) | Functional |
| 10 | [Cold start, winter lay-up, fuel reserve and trafficability](stage-10-cold-start-winter-lay-up-fuel-reserve-and-trafficability.md) | Functional |
| 11 | [Combine setup, header scope and harvest losses](stage-11-combine-setup-header-scope-and-harvest-losses.md) | Functional |
| 12 | [Contractor fallback when capacity is short](stage-12-contractor-fallback-when-capacity-is-short.md) | Partially functional |
| 13 | [Failure modes, economics, invariants and repeatability](stage-13-failure-modes-economics-invariants-and-repeatability.md) | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. MO-05 (High) — no authorized fixed-seed run.
2. MO-02/MO-03 (Medium) — conditional Night recovery and two-phase wage settlement.
3. MO-01 (Low) — American-spelling module citation drift.

## Now-fixed items (prior gaps that no longer reproduce)

- MO-04 'cold-start/lay-up/trafficability applied only at execution' — RESOLVED: `scheduler/machine-capability.ts:100-282` is a shared pre-bind/activation gate returning `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `MACHINE_OUT_OF_SERVICE` with enabling tools; trafficability gated at creation/dispatch (`registry-work-order-planting.ts:664`, `scheduler/index.ts:832`). _[source-verified]_
- Prior missing combine setting-window consumers — resolved: `machinery.ts:1352-1397` with persisted loss. _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority..

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `MO-01` — Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority.
- `MO-02` — Medium — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured, night-exposed.
- `MO-03` — Medium — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted.
- `MO-05` — High — High — No authorized fixed-seed 365-day run; role profitability not runtime-probed.

Resolved since the prior audit:

- MO-04 cold-start/lay-up/trafficability (already resolved) — **Re-verified fixed:** `scheduler/machine-capability.ts` is a shared pre-bind gate returning `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY`; `workWindowGateForOrder`/`workWindowOperationForOrder` (`work-windows.ts`) are the exported order-level authorities

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
