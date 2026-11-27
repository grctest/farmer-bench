# Named-constants extraction — analysis-only audit

Read-only audit of meaningful inline literals and existing constant owners (2026-11-27). No literal was changed; every extraction is a proposal in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer extracting constants without changing any value, computation or architecture boundary. Grounding docs read first: `lat.md/design-decisions.md`, `lat.md/core-primitives.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/error-model.md`, `README.md`, `CONTRIBUTING.md`, plus the rest of the non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step1-find-meaningful-literals.md](step1-find-meaningful-literals.md) | Find meaningful literals |
| [step2-check-existing-owner.md](step2-check-existing-owner.md) | Check for an existing owner |
| [step3-extract-in-place.md](step3-extract-in-place.md) | Extract in place with Purpose/Owner/Sync |
| [step4-keep-frozen-values-frozen.md](step4-keep-frozen-values-frozen.md) | Keep frozen values frozen |
| [step5-update-documentation.md](step5-update-documentation.md) | Add backlinks / narrow links |
| [step6-validation.md](step6-validation.md) | `bun run types/lint/check/reference:check`, `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked extractions |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Meaningful gaps found.** The frozen anchors named by the prompt (`DAYS_PER_CROP_YEAR`, `CANONICAL_SYSTEM_ORDER`, `RNG_STREAMS`, `ERROR_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `PHASE_WINDOWS`) already exist and must not be re-inlined. The real gaps are duplicated domain literals: `365` in `catalog/crops.ts` and `engine/agronomy.ts`, a 21-day spray-drift window, a 24 h/day labour cap, a 40-acre catalog anchor, and a duplicated 128-character seed cap in the CLI. None was extracted here.
