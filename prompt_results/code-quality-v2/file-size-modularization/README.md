# File-size modularization — read-only audit (re-run 2026-11-28)

Re-run of the 1,500-line file gate and module-seam audit. No file was split, moved or re-exported; every split is proposed in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer planning a zero-behavior-change module split with a stable public API. Grounding docs read first: `lat.md/testing.md`, `lat.md/scripts-and-tooling.md`, `lat.md/architecture.md`, `lat.md/design-decisions.md`, `lat.md/api-barrels.md`, `lat.md/public-api.md`, `README.md`, `CONTRIBUTING.md`, plus the full non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Inventory files at/above the 1,500-line target |
| [step-2-choose-seams.md](step-2-choose-seams.md) | Choose domain/phase/group seams |
| [step-3-planned-split-map.md](step-3-planned-split-map.md) | Planned boundaries, moved symbols, barrel re-exports |
| [step-4-apply-and-reexport.md](step-4-apply-and-reexport.md) | Apply/re-export plan and link updates |
| [step-5-keep-gates-green.md](step-5-keep-gates-green.md) | Orphans, unused exports, cycles, architecture gates |
| [step-6-validation.md](step-6-validation.md) | `check` / `reference:check` / golden / `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked splits + resolved items |
| [validation-evidence.md](validation-evidence.md) | Command outputs |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Gate red on stale baselines; split plan feasible.** The prior "audit evidence counted as source" cause is fixed (`prompt_results/` now excluded). A faithful reimplementation of `scripts/check-file-length.ts` now finds **12 baselined source files that grew past their recorded sizes** — `observe-views.ts` 3521 > 3467, `machinery.ts` 3164 > 3119, and 10 more. No split has landed. [runtime-probed / committed-artifact]

## Evidence labels

- **[source-verified]** — direct read of `src/`, `scripts/`, `lat.md/` on 2026-11-28.
- **[runtime-probed]** — faithful gate reimplementation under Node; `lat check`, `tsc`, `biome`.
- **[committed-artifact]** — `scripts/file-size-baseline.json`, `lat.md/code-quality-improvements.md`.

## Blockers

`bun` not installed → canonical `bun run file-size`, `check`, graph gates and reference-year checks not executed. Fixed seed `--seed 1`; no live model provider.
