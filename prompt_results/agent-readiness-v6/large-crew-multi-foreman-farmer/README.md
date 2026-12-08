# Large-crew multi-foreman farmer — audit index

Persona: a large operation with many employees and two or more foreman-led teams.
Scope: hierarchy management, delegation, task review, payroll/compliance over a 365-day season.

**Overall verdict: Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- Technical support: Partially functional — the hierarchy, delegation and task-lifecycle
  surfaces are registered and wired to real engine mutations, but some status surfaces hide
  persisted state, and no end-to-end run was executed.
- Economic result: **Not verifiable** — no fixed-seed 365-day crew run exists in this audit;
  whether extra hands net positive after wages, hiring, comp and compliance is unproven.

Enhancement pass: 2 confirmed (CRE-04, CRE-L1), 0 corrected, 0 invalidated, 0 new, 1 needs-runtime (CRE-01). See [findings-and-fixes.md](findings-and-fixes.md).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Documents
- [stage-hiring.md](stage-hiring.md)
- [stage-org-design.md](stage-org-design.md)
- [stage-crew-configuration.md](stage-crew-configuration.md)
- [stage-delegation.md](stage-delegation.md)
- [stage-task-lifecycle.md](stage-task-lifecycle.md)
- [stage-payroll-and-compliance.md](stage-payroll-and-compliance.md)
- [stage-outcome.md](stage-outcome.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Evidence classes: source-verified, committed-artifact, runtime-probed, historical.
This audit is source-only; every claim below is source-verified or explicitly marked unproven.
