# File-size modularization — analysis-only audit

Read-only planning audit of the 1,500-line file gate and module seams (2026-11-27). No file was split, moved or re-exported; every split is proposed in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer planning a zero-behavior-change module split with a stable public API. Grounding docs read first: `lat.md/testing.md`, `lat.md/scripts-and-tooling.md`, `lat.md/architecture.md`, `lat.md/design-decisions.md`, `lat.md/api-barrels.md`, `lat.md/public-api.md`, `README.md`, `CONTRIBUTING.md`, plus the rest of the non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Inventory files at/above the 1,500-line target |
| [step-2-choose-seams.md](step-2-choose-seams.md) | Choose domain/phase/group seams |
| [step-3-planned-split-map.md](step-3-planned-split-map.md) | Exact new boundaries, moved symbols, barrel re-exports |
| [step-4-apply-and-reexport.md](step-4-apply-and-reexport.md) | Apply/re-export plan and link updates |
| [step-5-keep-gates-green.md](step-5-keep-gates-green.md) | Orphans, unused exports, cycles, architecture gates |
| [step-6-validation.md](step-6-validation.md) | `bun run check/reference:check`, golden, `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked splits and gate failures |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Fail at the gate; split plan is feasible.** A faithful reimplementation of `scripts/check-file-length.ts` finds 2 NEW oversized files (audit-output evidence under `prompt_results/agent-extra-readiness/...`, not covered by `AUDIT_OUTPUT_PREFIXES`) and 2 source files one line beyond their baselines (`observe-alerts.ts` 2375>2374, `observe-views.ts` 3467>3466). The largest source file is `engine/observe-views.ts` at 3,467 lines; existing seams (per-group registry files, leaf modules, observation slices) make a zero-behavior-change split practical. `bun` is missing, so the canonical gate was not executed.
