# Routine-procedures farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

The five paid routine actions (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`) are registered once, reachable, state-gated, seeded on an isolated stream, posted to the ledger and persisted as bounded records. Current source **refutes** the prior report's central claim: `husbandryProcedureScore` is now consumed by `herdWelfare` and `procedureSaleMultiplier`, and `skill`/`SKILL_TOO_LOW` enabling-tool gaps are closed. What remains is an observability gap (`followUpDueDay` has no consumer) and a settlement gap (`procedureSaleMultiplier` is published in observation but never used by a sale outlet). Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — execution, downstream welfare and recovery tools are live; follow-up deadlines and buyer-side pricing are not wired.
- **Economic viability:** Not verifiable — no authorized fixed-seed counterfactual; committed reference seeds 1–3 are unprofitable (README.md:3, committed-artifact).

## Scope and run parameters

Persona: stockmanship technician matching each procedure to a skilled operator, paying the per-head fee, accepting seeded complication risk and banking records. Out of scope: health programmes, muster sessions, breeding, marketing, household/succession. Default run `standard` herd detail; `realism_v1` adds cohort/individual detail but does not change this action table. Horizon 365 days. Audit seed would be `--seed 1` for any authorized probe. **No probe run**: no operator authorization given, so all runtime claims are **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, dispatcher, routine-husbandry, welfare, sale-gate, observe, ledger, workforce and invariant code were traced. Prior findings were treated as historical leads only. No `bun test`, check chain, CLI, live provider or fixed-seed probe was run. Labels used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Skill gating | Fully functional | [stage-2-skill-gating.md](stage-2-skill-gating.md) |
| 3 Execution | Fully functional | [stage-3-execution.md](stage-3-execution.md) |
| 4 Downstream reads | Partially functional | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) |
| 5 Vet interplay | Partially functional | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) |
| 6 Complication costs | Partially functional | [stage-6-complication-costs.md](stage-6-complication-costs.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **RP-01 (High):** `procedureSaleMultiplier` is consumed only by `observe.ts`; no sale outlet applies it, so a clean procedure history cannot change realized price.
- **RP-02 (Medium):** `followUpDueDay` is persisted on complication records but has no consumer — no alert or due-work readout reaches the agent.
- **RP-03 (Low):** two × three extra species guards in the handler duplicate the engine species table and emit a different code (`WRONG_SPECIES` vs `SPECIES_NOT_ALLOWED`).
- **RP-04 (Low):** no persona-specific skilled-vs-skipped profitability counterfactual exists.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
