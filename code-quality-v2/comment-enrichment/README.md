# Comment enrichment — v2 analysis-only audit

Read-only, source-verified audit of FarmBench documentation comments against
`CONTRIBUTING.md#Documentation comments` (Purpose / Owner / Sync). This is the
**v2** re-audit: prior findings in `code-quality/comment-enrichment/` were treated
as a light cross-check only; every finding below was re-verified against the
current working tree.

**Hard rule:** no repository file was changed. Every fix is proposed text only.

## Files

| File | Purpose |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol, concrete before/after proposals, and evidence. In-scope findings are separated from out-of-scope blockers. |
| [step-1-detect-restatements.md](step-1-detect-restatements.md) | Step 1 — detect name-only restatements and dangling fragments. |
| [step-2-enrich-in-place.md](step-2-enrich-in-place.md) | Step 2 — proposed in-place Purpose/Owner/Sync rewrites. |
| [step-3-preserve-coverage.md](step-3-preserve-coverage.md) | Step 3 — coverage/deletion check and the enforcement gap. |
| [step-4-domain-specificity.md](step-4-domain-specificity.md) | Step 4 — units, calibrated/provisional status, frozen order and authority. |
| [step-5-backlinks-intact.md](step-5-backlinks-intact.md) | Step 5 — `// @lat:` adjacency and target resolution. |
| [step-6-validation.md](step-6-validation.md) | Step 6 — validation commands and their actual results. |
| [validation-evidence.md](validation-evidence.md) | Raw command output captured during this audit. |

## Bottom line

All nine section-4 fixes from the prior audit are present in the current code and
all section-4 backlink targets resolve. The remaining gap is the **long tail**:
design-doc-cited authority symbols outside section 4 still carry restatement
comments, one comment is a **truncated fragment** (`EXPLOIT_BOT_IDS`), and the
coverage/quality check is not wired into `bun run check`. Validation could not be
certified because this environment intermittently returns `EIO (os error 5)` and
the lat tooling is non-functional — both are recorded as out-of-scope blockers.
