# Farm-owner entity readiness audit — index

Entity: `W-owner` ("Farm owner"), role string `owner`. Scope: strictly the working-capacity owner; home/family/housing/off-duty time and succession narrative are out of scope except the one off-farm-income line blocked by injury.

Prompt executed: `plan-prompt/workers-01-farm-owner.md` (single standalone run). Working directory: `/workspace/farmer-bench`. No source, test, catalog, config, or `lat.md/` modification was made. No sibling folder under `entity-readiness/workers/` was read or written.

## Verdicts

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — real injury/capacity/fatigue/supervision/settlement loops exist, but a critical identity-collision defect, a dead `owner_operator` band, dead owner-outcome helpers, and an unreachable lifecycle seam remain |
| Economic viability | **Not verifiable** — source-only audit; dispatcher probes not authorized; no fixed-seed 365-day run was executed |

Finding counts: **Critical 1, High 3, Medium 1, Low 2** (7 total). See `findings-and-fixes.md`.

## Evidence labels

- **source-verified** — read directly from current `src/` during this audit.
- **committed-artifact** — dated committed doc/baseline (design map or reference artifact); not proof of today's runtime.
- **runtime-probed** — none in this audit (no dispatcher/CLI/live-provider run authorized).
- **historical** — prior audit/plan text; IDs/probes only, never used to establish current status.

## Stage documents

One document per §3 stage, each with an evidence matrix and the full trace.

| Stage | File | Gate result |
|---|---|---|
| 1 Identity, role, inhabitation | `stage-1-identity-role.md` | Partially functional |
| 2 Best/worst assignment, conditions | `stage-2-assignment-conditions.md` | Partially functional |
| 3 Skills, certifications, training exemption | `stage-3-certification-exemption.md` | Fully functional |
| 4 Scheduling, capacity, fatigue, 12 h cap | `stage-4-capacity-fatigue.md` | Partially functional |
| 5 Task assignment, supervision, span | `stage-5-supervision-span.md` | Partially functional (Critical defect) |
| 6 Payroll, unpriced labour, off-farm income | `stage-6-payroll-offfarm.md` | Partially functional |
| 7 Safety, PPE, injury, illness | `stage-7-injury-illness.md` | Partially functional |
| 8 Performance, autonomy, self-supervision | `stage-8-autonomy-performance.md` | Fully functional |
| 9 Owner duties across engines | `stage-9-engine-interactions.md` | Fully functional (source-verified reachability) |
| 10 Failure modes: unavailable/retired/deceased/rejection | `stage-10-failure-modes.md` | Partially functional |
| 11 Observation, status, next enabling tool | `stage-11-observation.md` | Partially functional |
| 12 Economics, profit, invariants, repeatability | `stage-12-economics-repeatability.md` | Not verifiable |

## Cross-cutting trace (applies to every stage)

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts`) → handler → engine mutation → scheduler/Night (`src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`) → observation (`src/farmbench/engine/observe.ts#buildObservation`) → ledger/scoring (`src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`) → invariants (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`).

## Files

- `findings-and-fixes.md` — ranked findings, exact fixes, positive/negative regressions.
- `verification.md` — evidence inventory, method, explicit non-probes, gate-by-gate summary.
