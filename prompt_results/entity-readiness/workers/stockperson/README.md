# Stockperson specialty audit

Entity: `stockperson` production specialty (label "Stock handling and health", `minSkill 0.5`).
It is a specialty assigned through `manage_workforce`, not a role string, and has no separate wage
band. Output of a source-first audit of `/workspace/farmer-bench`; nothing outside
`prompt_results/` was modified.

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (enhancement pass).
Enhancement pass: re-verified against current source. 2 findings confirmed, 1 corrected (SP-03, citations
only, severity unchanged), 0 invalidated, 0 new. Runtime not re-probed.

- **Technical result:** The specialty is defined with the published floor and gates real stock
  work: health-sensitive care tasks, mutating `manage_herd_work` sessions, and herd-health
  diagnostics. BCS history, FEC/drench, foot trim, quarantine, movement certificates, deadstock
  disposal and biosecurity consequences exist in source. The main gap is that the specialty's
  authority covers only a subset of the advertised duties: quarantine, deadstock disposal,
  non-invasive husbandry procedures and movement are not bound to a stockperson, and deadstock/vet
  work has no PPE gate even though spray and flower-cut work do.
- **Economic result:** **Not verifiable** here. Treatment costs and avoided losses are
  source-verified as paths, but no season was run.

## Evidence setup

Seed `42`, current ruleset, `standard diversified farm`, 365 days. Runtime **not re-probed**.

## Files

- [stage-1-identity-and-qualification.md](stage-1-identity-and-qualification.md) - stages 1-3.
- [stage-2-scheduling-and-authority.md](stage-2-scheduling-and-authority.md) - stages 4-6.
- [stage-3-safety-and-performance.md](stage-3-safety-and-performance.md) - stages 7-8.
- [stage-4-effectiveness-and-economics.md](stage-4-effectiveness-and-economics.md) - stages 9-12.
- [findings-and-fixes.md](findings-and-fixes.md).
- [verification.md](verification.md).
