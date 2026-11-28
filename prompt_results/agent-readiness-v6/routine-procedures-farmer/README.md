# Routine-procedures farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

The five paid routine husbandry actions (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`) are registered once, reachable, state-skill-gated, seeded on the isolated `husbandry.routine` stream, double-entry posted and persisted as bounded records. Current source **still** leaves two wiring gaps from the prior audit: the procedure-sale multiplier is published in observation but never consumed by a sale outlet, and `followUpDueDay` is written but has no reader. The prior claims that procedure score was unused and that `SKILL_TOO_LOW`/caller `skill` were unhandled are **resolved** in current source. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — execution, welfare propagation and enabling tools are live; follow-up deadlines and buyer-side price effects are not wired.
- **Economic viability:** Not verifiable — no authorized fixed-seed counterfactual; committed reference seeds 1–3 are unprofitable (README.md:3, committed-artifact).

## Scope and run parameters

Persona: stockmanship technician matching each procedure to a skilled operator, paying the per-head fee, accepting seeded complication risk and banking records. Out of scope: health programmes, musters, breeding, marketing, household/succession. Default run `standard` herd detail; `realism_v1` adds cohort/individual detail without changing this action table. Horizon 365 days / 1460 ticks. Any authorized probe would use `--seed 1`. **No probe run** — no operator authorization, so runtime behavior is **not re-probed**.

## Method and evidence labels

Prompt and non-test `lat.md/` implementation-map docs plus root `README.md`/`CHANGELOG.md` were read; `src/` registry, dispatcher, routine-husbandry, welfare, observe, sale-gate, workforce, ledger and invariants symbols were traced directly. Prior findings were treated as historical leads. No `bun test`, check chain, CLI, provider or fixed-seed probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts (current open)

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
| 5 Vet interplay | Fully functional | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) |
| 6 Complication costs | Partially functional | [stage-6-complication-costs.md](stage-6-complication-costs.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **RP-01 (High):** `procedureSaleMultiplier` is consumed only by `observe.ts:492`; no sale outlet applies it, so a clean procedure history cannot change realized price (source-verified).
- **RP-02 (Medium):** `followUpDueDay` is persisted on complication records but has no consumer — no alert or enabling tool reaches the agent (source-verified).
- **RP-03 (Low):** handler duplicates species gating for three actions and emits `WRONG_SPECIES` where the engine emits `SPECIES_NOT_ALLOWED`; complication/treatment ids omit year/herd (source-verified).
- **RP-04 (Low):** no persona-specific skilled-vs-skipped counterfactual; reference seeds 1–3 unprofitable (committed-artifact).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
