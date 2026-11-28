# preventive herd-health farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Programme scheduling, due gating, noisy diagnostics, vaccination routing with a new `call-vet` path, Night cold-chain passes and live disease callers are source-supported. Gaps are a synthetic (unmaterialized) fridge view, no care-ledger stamp from programme tasks, and no persona counterfactual.

Economic viability: Not verifiable from source alone. No fixed-seed complete-programme-vs-gap lane exists; diagnostics are advisory to production for several kinds. Neither seed 1 nor the generic reference establishes preventive-care profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Scheduled vaccinations, pregnancy checks, lameness scoring, FEC/SCC diagnostics and vaccine cold chain. Out of scope: ration formulation, breeding, housing and price strategy (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Scheduling | Fully functional by source | [stage-2-scheduling.md](stage-2-scheduling.md) |
| 3 | Diagnostics | Partially functional | [stage-3-diagnostics.md](stage-3-diagnostics.md) |
| 4 | Vaccination routing | Partially functional | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) |
| 5 | Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 | Coverage | Fully functional by source | [stage-6-coverage.md](stage-6-coverage.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **PHH-12 (High, design):** no fixed-seed complete-programme-vs-gap lane; `V6_PERSONA_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`) has no herd-health programme entry.
2. **PHH-8 (Low):** `herdWorkFor` (`src/farmbench/engine/herd-work.ts:86`) returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only farm reports a perfect cold chain with no recorded state.
3. **PHH-11 (Low):** programme diagnostics/vaccination never call `recordCareTask` (`src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/care.ts#recordCareTask:368`), so no care stamp or neglect relief is recorded.

## Now-fixed / re-verified items

- **PHH-6 — FIXED (re-verified, source-verified).** `taskIsDue` gates diagnostics with a specific `TASK_NOT_DUE` result (`src/farmbench/engine/herd-health-programme.ts:234-247,397`).
- **PHH-4 — FIXED (re-verified, source-verified).** `routineOperatorSkill` replaces caller skill (`src/farmbench/tools/registry/herd-health.ts:12,91`).
- **Night wiring — FIXED (re-verified, source-verified).** `advanceHerdWorkNight` (`herd-work.ts:438`) is called from the private `runNightDomainPasses` in `src/farmbench/engine/labor-system.ts` (itself called from the Night pass), so cold-chain work runs each Night with power dependence.
- **New alternate vet route (source-verified).** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock:18` was added in `d65e9624`; it does not stamp a care record, which reinforces PHH-11 rather than resolving it.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
