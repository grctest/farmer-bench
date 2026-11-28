# Documentation-state reconciliation — read-only audit (re-run 2026-11-28)

Re-run of the documentation-as-snapshot reconciliation against current source and tests. No repository file was edited; proposed prose edits are text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: documentation owner whose job is accuracy, not optimism. Grounding docs read first: `README.md`, `lat.md/lat.md`, `lat.md/cli-and-operations.md`, `lat.md/cli-commands.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/testing-readiness.md`, `lat.md/design-decisions.md`, `lat.md/remediation-state.md`, plus the full non-test `lat.md/` corpus. `plans/`, `deferred/`, generated instruction files and audit folders were not edited.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-claim-inventory.md](step-1-claim-inventory.md) | Claim checklist with implemented / partial / planned status |
| [step-2-evidence-check.md](step-2-evidence-check.md) | Trace each claim to a source symbol or test |
| [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md) | Reword intent-as-shipped claims |
| [step-4-section-hygiene.md](step-4-section-hygiene.md) | Leading paragraphs and empty headings |
| [step-5-link-continuity.md](step-5-link-continuity.md) | Wiki-link validity and navigation updates |
| [step-6-validation.md](step-6-validation.md) | `lat check` / `bun run check` / CLI evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked fixes + resolved items |
| [validation-evidence.md](validation-evidence.md) | Command outputs |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Two prior findings resolved; structural gate failures remain.** The V10 claim and the scored-run persistence claim are now accurately documented. Still open: audit-folder inventory text inside `lat.md/testing-readiness.md`, and two red gates — function-size (12 offenders) and file-size (12 baselined files grew). [source-verified / runtime-probed]

## Evidence labels

- **[source-verified]** — direct read of `src/`, `lat.md/`, `README.md`, `scripts/` on 2026-11-28.
- **[runtime-probed]** — faithful reimplementations of the two gate scripts executed under Node; `lat check`, `tsc`, `biome`.
- **[committed-artifact]** — `scripts/file-size-baseline.json`, `package.json` scripts, `lat.md/code-quality-improvements.md`.

## Blockers

`bun` not installed → `bun run check` and the advertised CLI probes (`farmbench --help`, `catalog check`, `smoke`, `run`) could not be executed. Fixed seed `--seed 1`; no live model provider.
