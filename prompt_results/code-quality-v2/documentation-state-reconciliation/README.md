# Documentation-state reconciliation — analysis-only audit

Read-only reconciliation of human-facing documentation against current source (audited 2026-11-27). No repository file was edited; proposed prose edits are text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: documentation owner whose job is accuracy, not optimism. Grounding docs read first: `README.md`, `lat.md/lat.md`, `lat.md/cli-and-operations.md`, `lat.md/cli-commands.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/testing-readiness.md`, plus the rest of the non-test `lat.md/` corpus. `plans/`, `deferred/`, generated instruction files and audit folders were not edited.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-claim-inventory.md](step-1-claim-inventory.md) | Claim checklist with implemented / partial / planned status |
| [step-2-evidence-check.md](step-2-evidence-check.md) | Trace each claim to a source symbol or test |
| [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md) | Reword intent-as-shipped claims |
| [step-4-section-hygiene.md](step-4-section-hygiene.md) | Leading paragraphs and empty headings |
| [step-5-link-continuity.md](step-5-link-continuity.md) | Wiki-link validity and navigation updates |
| [step-6-validation.md](step-6-validation.md) | `lat check` / `bun run check` / CLI evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked documentation fixes |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Partial.** Most README readiness claims are accurate and conservative, but two structural claims are stale: V10 is described as always returning a gate result although `evaluateValidityGates` omits it when evidence is absent, and the new scored-run persistence path for `scripted_farm_year` is absent from the CLI docs. `lat check` passes; `bun run check` and CLI probes could not run because `bun` is not installed.
