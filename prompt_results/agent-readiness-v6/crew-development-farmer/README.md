# Crew-development farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The worker-record loop is largely live: specialty floors, paid training/certification, spend authority at delegation and activation, standing duties and three separate rolling scores all have production callers and Night jobs. Coverage gaps remain (certification gate on dangerous work, owner-only duty execution detail) and no season was run.

- **Technical support:** Partial-to-strong. Every cited workforce, performance, delegation and scheduler helper resolves to a live mutation/Night/capacity caller; scores are separated and invariants assert standing duties.
- **Economic viability:** Not demonstrated. Hiring, training, certification, wages, withholding and work-quality effects are modeled, but no fixed-seed profitability result was probed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/55-crew-development-farmer.md` §3 stages 1–7: orientation, specialties, certification and training, spend authority, rosters, scores, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config hired hands present; worker seams absent, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 2 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Specialties | Partially functional | [stage-2-specialties.md](stage-2-specialties.md) |
| 3 Certification and training | Partially functional | [stage-3-certification-and-training.md](stage-3-certification-and-training.md) |
| 4 Spend authority | Partially functional | [stage-4-spend-authority.md](stage-4-spend-authority.md) |
| 5 Rosters | Partially functional | [stage-5-rosters.md](stage-5-rosters.md) |
| 6 Scores | Partially functional | [stage-6-scores.md](stage-6-scores.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CW-01 — setSpendLimit accepts any finite non-negative limit with no bound or owner check
2. CW-02 — Certification is not the only credential path; specialty floors can be met by training alone
3. CW-03 — Duty completion ids have no explicit duplicate-completion guard in the tool response
4. CW-04 — hireMarketPoolSize/hireSurgeMultiplier are deterministic but not exposed as a single advertise-and-hire loop

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
