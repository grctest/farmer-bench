# Preventive herd-health farmer — agent readiness v6

## Overall verdict

**Partially functional.** Programme scheduling, due-gated diagnostics, vaccination routing with cold-chain efficacy, coverage-adjusted disease risk and employment of the care/vet alternate routes are live. Dated findings that diagnostics ignore due dates and trust caller skill are closed in current source. Residual debt: programme tasks do not stamp the care ledger, the fridge seam is synthetic until a power event, and there is no health-specific counterfactual. Economic viability is **not verifiable**.

- Technical support: Partial — preventive care mechanics are wired; care-ledger and exposure seams are incomplete.
- Economic result: Not verifiable — no runtime probe and no health counterfactual lane.

## Scope

Preventive-medicine veterinarian scheduling vaccinations, pregnancy checks, lameness scores, FEC and SCC tests with a working vaccine fridge over 365 days. Out of scope: ration formulation, breeding, housing, price strategy (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (and `realism_v1` noted); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Scheduling | Fully functional (technical) | [stage-2-scheduling.md](stage-2-scheduling.md) |
| 3 Diagnostics | Fully functional (technical) | [stage-3-diagnostics.md](stage-3-diagnostics.md) |
| 4 Vaccination routing | Partially functional | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Coverage | Fully functional (technical) | [stage-6-coverage.md](stage-6-coverage.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **PHH-12 (High, design):** no fixed-seed complete-programme versus deliberate-gap counterfactual lane; `V6_PERSONA_LENSES` has no health-programme entry.
- **PHH-8 (Low):** `herdWorkFor` returns a synthetic zero-excursion fridge when no seam exists, and Night materializes it only on outage or when already present — a programme-only farm reports a perfect cold chain with no observed state.
- **PHH-11 (Low):** programme diagnostics/vaccination do not call `recordCareTask`, so no care-ledger stamp or neglect effect is recorded.
- Symbol note: prompt-cited `runNightDomainPasses` is a **private** function at `src/farmbench/engine/labor-system.ts:678` (live Night caller at :700,1256), not an exported symbol.

## Closed since the dated prior report (source-verified)

- PHH-6: `runHealthDiagnostic` now calls `taskIsDue` and returns `TASK_NOT_DUE` with `nextDueDay` (`src/farmbench/engine/herd-health-programme.ts:234-247`).
- PHH-4: the tool derives skill from `routineOperatorSkill(state, operatorId)` and echoes caller `operatorSkill` as ignored (`src/farmbench/tools/registry/herd-health.ts:87-93`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
