# Evidence-assembly-completeness farmer — audit index

**Verdict: Partially functional.** Completeness helpers now have a live blocking caller in the publication gate, and `--base` sections are normalized instead of silently dropped; the release step still uses `--self-check`, which can never produce a complete V1–V5/V8 bundle, so completeness is not visible on the release path. Technical support: partial. Economic outcome: not this lens, not re-probed.

Evidence: **source-verified** (direct reads of current `src/farmbench/validity/*`, `scripts/validity-gates.ts`, `scripts/release.ts`) and **runtime-probed** (read-only `--collect --base` and `--self-check --pretty` on 2026-11-28; no live model).

## Stage map

| Stage | Document | State |
|---|---|---|
| 1 Orientation | `01-orientation.md` | works |
| 2 Assemble | `02-assemble.md` | works |
| 3 Automated collection | `03-automated-collection.md` | works, skip silent |
| 4 Completeness check | `04-completeness-check.md` | works in publish gate |
| 5 Missing-section report | `05-missing-section-report.md` | partial |
| 6 Partial probe | `06-partial-probe.md` | works |
| 7 Release wiring | `07-release-wiring.md` | broken |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | partial |

## Resolved since the stale deliverable

- `validityEvidenceComplete` now has a live blocking caller: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:51-65`.
- `--base` normalization now maps `v1`–`v10` keys to input fields (`scripts/validity-gates.ts#normalizeEvidenceBase:333-407`); probe confirmed `v4`/`v8` supplied via `--base` appear in the assembled evidence.
- The publication gate no longer bypasses completeness (`evidenceComplete` gates `allowed`).
