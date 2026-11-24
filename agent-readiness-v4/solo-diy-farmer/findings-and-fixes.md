# Findings and fixes — solo DIY farmer (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open` or `NEW` was re-opened against current source. No probe was run in v4 — claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** blocks the persona goal or misleads the benchmark; **High** real state/behavior defect; **Medium** misleading readout/degraded planning; **Low** boundary/ergonomics/doc residual. Status: **FIXED**, **PARTIAL** (sub-item fixed, outcome short — seed 1 unprofitable), **still-open**, **NEW**, **REGRESSED** (none NEW/REGRESSED here).

---

## NEW-1 — Low — still-open — Unavailable `rest_until_fit` still advertised

**Evidence.** `src/farmbench/runner/dispatcher.ts:1048-1063` returns static `alternatives` including `rest_until_fit` for a blocked owner with `crewHired === 0`, while `src/farmbench/tools/registry/labor.ts:449-453` gates `rest_until_fit` on `isOwnerUnavailable(...)`. `blockedCapabilities` persist into convalescence (`src/farmbench/engine/labor-system.ts`). Source-verified, runtime not re-probed.
**Exact fix.** Derive alternatives from tools actually available: when `crewHired === 0 && !isOwnerUnavailable && recoveryDaysRemaining > 0`, advertise `['get_owner_status','end_day']`. Alternatively widen the `rest_until_fit` predicate to `isOwnerUnavailable(...) || recoveryDaysRemaining > 0`. Add a regression for a blocked convalescent.

## NEW-3 — Low — still-open — Tool-level observation omits `rounds`

**Evidence.** `src/farmbench/tools/registry/observe.ts#get_observation` passes no `rounds` option, though `src/farmbench/engine/observe.ts#buildObservation:1110` accepts `options.rounds` and dispatcher envelopes expose `roundsUsed`/`roundsLeft`/`phaseClosing`/`ROUND_BUDGET_LOW`.
**Exact fix.** In `get_observation`, pass `rounds` derived from `sessionOperatorTelemetry(session)` so a morning observation reports `{used, left, max: 5, phase: 'morning'}`.

## NEW-4 — Low — still-open — No strategy-specific external-labor result code

**Evidence.** `src/farmbench/tools/tool-codes.ts` has no `EXTERNAL_LABOR_DISABLED`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` returns generic `PHASE_NOT_ALLOWED` for a gated hire tool when `allowExternalLabor = false` (tools are hidden from `availableTools()` but callable).
**Exact fix.** Add `EXTERNAL_LABOR_DISABLED` to `tool-codes.ts` and return it with a reason whenever `externalLaborAllowed(state) === false` and the tool is `hire_worker`/`hire_contractor`/`assign_task`/`delegate_work_order`.

## S11 — Critical — PARTIAL — Benchmark profitability flags verified; seed 1 unprofitable

**Evidence.** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 `profitable: false`). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, not because a seed is unprofitable. Solo-pure driver profit not re-probed and no no-hire band exists — the reason for PARTIAL.

## S12 — Low — FIXED — Stale doc clause

**Evidence.** `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks and the exact profits (−478,835 / +945,707 / +1,469,650 cents); `README.md:3` mirrors it. The v3 "profitable on one of the three seeds" / "unprofitable on all three" contradiction is gone.

## NEW-2 — Low — FIXED — Owner-hours helper no longer dead

**Evidence.** `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState:196` is now imported and spread into `get_action_capacity` at `src/farmbench/tools/registry/scheduler.ts:222`. The core S4 defect (2-crew readout) remains fixed via `capacityResourcesForState:80` (`crew: 1 + employed`).

## Fixed paths preserved

S1 injured-owner alternatives + `rest_until_fit` (`dispatcher.ts:1024-1063`, `labor.ts:445`); S2 exposure choke (`dispatcher.ts` `ownerExposureForTool`/`resolveOwnerExposure`); S3 `ownerCapacityMultiplier` in `capacity.ts`/`scheduler/index.ts`; S4 solo crew = 1 (`capacity.ts:80`); S5 round advisories (`dispatcher.ts`); S6 injury-pause carry-over exemption + `autoResumeDecision`; S7 active qualification re-check (`scheduler/index.ts:346-380`); S8 strategy-aware `crewHint` (`labour-management.ts`); S9 elevator rejection hint (`markets.ts`); S10 scripted dry/retry/haul (`scripted.ts`); S13 `allowExternalLabor` gating; N1 read-only reflection exemption (`dispatcher.ts:640-641`); N2 `end_day` skip preview + `advance_one_day`.

## v3 findings now closed or downgraded by applied fixes

- **S11 (publication half only)** — bidirectional flag checks and corrected `lat.md/validity-evidence.md`/`README.md:3`; the finding stays **PARTIAL** because seed 1 remains unprofitable and no no-hire band exists.
- **S12** — corrected `lat.md/validity-evidence.md:11`.
- **NEW-2** — `ownerHoursForState` wired into `get_action_capacity`.
- No other v3 still-open solo finding was closed.

## Recommended fix order

1. NEW-1 (advertise only callable escapes).
2. NEW-3 (rounds in observation) and NEW-4 (strategy-specific result code).
3. Preserve S1–S10/S13/N1/N2 regressions; do not reintroduce injury dead ends or phantom capacity.
