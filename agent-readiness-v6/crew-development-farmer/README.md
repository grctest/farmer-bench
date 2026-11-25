# Crew-development farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Specialty skill factors, seed-addressed certification exams, spend limits, standing duties, performance/reliability rolls and pay withholding are live through current source; the v4 specialty, reliability and exam findings are closed here. Spend authority only prices `acres`, duty attendance has no direct payroll/morale consequence, and several scores remain unobservable; no crew-specific profitability band is published. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `manage_workforce`, `train_worker`, `delegate_work_order`, `verify_task` and the Night labour/delegation passes have live handlers and callers, but the spend-cap and duty-attendance mechanics are incomplete.
- **Economic viability:** Not demonstrated. The committed reference leaves seed 1 unprofitable and no crew band exists.

## Scope

`prompts/55-crew-development-farmer.md` §3 stages 1–7: orientation, specialties, certification/training, spend authority, rosters, scores, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening labour/worker state, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v1/v2/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 2 | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Specialties | Fully functional | [stage-2-specialties.md](stage-2-specialties.md) |
| 3 Certification and training | Fully functional | [stage-3-certification-and-training.md](stage-3-certification-and-training.md) |
| 4 Spend authority | Partially functional | [stage-4-spend-authority.md](stage-4-spend-authority.md) |
| 5 Rosters | Partially functional | [stage-5-rosters.md](stage-5-rosters.md) |
| 6 Scores | Partially functional | [stage-6-scores.md](stage-6-scores.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CD-01 — spend authority prices only `acres × 1800¢`, so non-acre delegated orders bypass the cap.
2. CD-02 — duty `no_show`/`late` has no direct incident/wage/morale consequence beyond the reliability score.
3. CD-03 — `manage_workforce` does not enumerate valid duty tasks.
4. CD-04 — specialty/reliability absent from `CrewReadinessObservation`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
