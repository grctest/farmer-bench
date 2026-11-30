# preventive herd-health farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Health-programme scheduling, due gating, diagnostics, vaccination routing, cold-chain Night pass and coverage/quarantine gates are source-supported. Two narrow gaps remain: a programme-only farm reports a synthetic zero-excursion fridge with no recorded state (PHH-8), and programme diagnostics/vaccination never stamp a care record (PHH-11).

**Economic viability:** Not verifiable from source alone. The prior "no health-programme lane" high finding (PHH-12) is **RESOLVED** — `v6-herd-health-programme-farmer` is now registered (`src/farmbench/validity/persona-lanes.ts:70`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). The lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not schedule full programmes against a deliberate-gap arm or measure quarantine days. Neither seed 1 nor the generic reference establishes persona profitability; no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Preventive care scheduling, diagnostics, vaccination routing, cold chain and coverage. Out of scope: ration formulation, breeding, housing and price strategy except where a health decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Scheduling | Fully functional by source | [stage-2-scheduling.md](stage-2-scheduling.md) |
| 3 | Diagnostics | Fully functional by source | [stage-3-diagnostics.md](stage-3-diagnostics.md) |
| 4 | Vaccination routing | Partially functional | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) |
| 5 | Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 | Coverage | Fully functional by source | [stage-6-coverage.md](stage-6-coverage.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **PHH-8 (Low):** `engine/herd-work.ts#herdWorkFor:86-95` returns a synthetic zero-excursion fridge and `advanceHerdWorkNight:438-450` materializes it only on outage or when already present, so a programme-only powered farm reports a perfect cold chain with no recorded state.
2. **PHH-11 (Low):** `engine/herd-health-programme.ts#runHealthDiagnostic:200` and `engine/livestock/call-vet.ts` never call `recordCareTask`, so programme care leaves no care-ledger stamp or neglect clearing.

## Now-fixed / re-verified items

- **PHH-12 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,70`) contains `v6-herd-health-programme-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). Remains a `proxy:true` 90-day synthetic-lot lane, not a programme-priced lane.
- **PHH-6 — FIXED.** `taskIsDue` gates diagnostics with a specific `TASK_NOT_DUE` result (`herd-health-programme.ts:234,397`).
- **PHH-4 — FIXED.** `routineOperatorSkill` replaces caller skill in `tools/registry/herd-health.ts`.
- **Night wiring — FIXED.** `advanceHerdWorkNight` is called from `engine/labor-system.ts:700` with power dependence.
- **Alternate vet route — source-verified.** `engine/livestock/call-vet.ts#callVetLivestock` is live; it does not stamp care, reinforcing PHH-11.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 2 open finding(s). Resolved: PHH-12 — no herd-health lane (High); PHH-6 — due gating; PHH-4 — routineOperatorSkill replaces caller skill; PHH Night wiring — cold-chain. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
