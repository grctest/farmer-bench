# Routine-procedures farmer — agent readiness v6

## Overall verdict: Partially functional

Dehorning, castration, tagging, hoof trimming and dental checks are single registered actions that post state-derived skill-gated fees, roll seeded complications on an isolated stream and bound records. The defining downstream promise is not met: procedure records and `husbandryProcedureScore` are consumed only by the invariant, not by welfare, sale gates or observation. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — execution is live, but downstream reads and follow-up visibility are absent.
- **Economic viability:** Not verifiable — no skilled-vs-under-skilled counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a stockmanship technician matching each procedure to a skilled operator, paying the fee, accepting seeded complication risk and banking records downstream systems can read. Out of scope: scheduled health programmes, muster sessions, breeding, marketing, household life. Horizon: 365 days, `standard` herd detail default.

## Method and evidence

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` livestock/workforce registries, routine-husbandry engine, welfare/sale/observation paths and settlement were traced. Prior `agent-readiness-v4` findings were consulted only after current-source analysis as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Skill gating | Partially functional | [stage-2-skill-gating.md](stage-2-skill-gating.md) |
| 3 Execution | Partially functional | [stage-3-execution.md](stage-3-execution.md) |
| 4 Downstream reads | Not functional | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) |
| 5 Vet interplay | Partially functional | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) |
| 6 Complication costs | Partially functional | [stage-6-complication-costs.md](stage-6-complication-costs.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **RP-01 (High):** `husbandryProcedureScore` and `herd.procedures` have no live consumer outside invariant validation; welfare, sale gates and observation ignore procedure history.
- **RP-02 (Medium):** `SKILL_TOO_LOW` rejection does not name a recovery tool (`train_worker`/`hire_worker`), while `OPERATOR_NOT_QUALIFIED` names `manage_workforce`.
- **RP-03 (Medium):** no procedure read tool or observation/follow-up-due alert.
- **RP-04 (Low):** `skill` remains in the advertised fallback arg-key set although the handler ignores it.
- **RP-05 (Low):** no persona-specific profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
