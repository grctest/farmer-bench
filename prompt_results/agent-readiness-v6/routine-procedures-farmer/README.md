# Routine-procedures farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (1 High, 1 Medium, 2 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with livestock/husbandry/workforce domains, `standard` herd detail (`realism_v1` adds cohort/individual detail without changing this action table), 365-day horizon / 1460 ticks. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. Reference seeds 1-3 are dated **committed-artifact** evidence and unprofitable; they do not establish persona profitability.

## Technical support (source-verified)

The five paid routine husbandry actions (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`) are registered once, reachable, state-skill-gated (`routineOperatorSkill`, ignoring caller `skill`), seeded on the isolated `husbandry.routine` stream, double-entry posted and persisted as bounded records (`MAX_PROCEDURES_PER_HERD`). The procedure score feeds welfare and an observation multiplier, and `SKILL_TOO_LOW` names `train_worker`. Two wiring gaps remain: `procedureSaleMultiplier` is published in observation but has no settlement caller (RP-01), and `followUpDueDay` is written on complication records with no reader (RP-02). Minor drift: handler-local species gating emits `WRONG_SPECIES` where the engine emits `SPECIES_NOT_ALLOWED`, and ids omit year/herd (RP-03). Prior claims that the score was unused and that skill/recovery were unhandled are **resolved**.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Procedure fees, complication costs, welfare, production, sale access, cash and NAV were traced but not measured; committed reference seeds 1-3 are unprofitable.

## Severity counts (current open)

Critical 0; High 1; Medium 1; Low 2. Total open findings: 4.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Skill gating | [stage-2-skill-gating.md](stage-2-skill-gating.md) | Fully functional |
| 3 | Execution | [stage-3-execution.md](stage-3-execution.md) | Fully functional |
| 4 | Downstream reads | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) | Partially functional |
| 5 | Vet interplay | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) | Fully functional |
| 6 | Complication costs | [stage-6-complication-costs.md](stage-6-complication-costs.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **RP-01 (High):** `procedureSaleMultiplier` consumed only by `observe.ts`; no sale outlet applies it.
- **RP-02 (Medium):** `followUpDueDay` persisted but no alert/enabling tool reads it.
- **RP-03 (Low):** duplicated species gating emits `WRONG_SPECIES` vs engine `SPECIES_NOT_ALLOWED`; ids omit year/herd.
- **RP-04 (Low):** no skilled-vs-skipped persona counterfactual.

## Now-fixed items (verified closed in current source)

- Prior "procedure score consumed only by an invariant": `husbandryProcedureScore` feeds `herdWelfare` and `procedureSaleMultiplier` (`livestock-welfare.ts:190,230`).
- Prior "`SKILL_TOO_LOW` names no recovery tool": handler emits `{ enablingTool: 'train_worker' }` (`registry-livestock-husbandry.ts:1415`).
- Prior "caller `skill` still advertised": `input-schema-fallbacks.ts:925` filters `skill` for `manage_livestock`; handler marks it `ignoredArgs` (`:1395`).
- Prior v4 caller-trusted skill / missing qualification gate / missing complication settlement / missing record cap: resolved by `routineOperatorSkill`, `routineProcedureQualified`, `applyRoutineProcedure` and `MAX_PROCEDURES_PER_HERD`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 2. Resolved since prior audit: RP-01.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
