# Prompt-analysis isolation — audit index

Analysis-only audit of whether shipped product surfaces reference the prompt/audit scaffolding. No repository file was changed; every proposed edit is prose in `findings-and-fixes.md`.

## Evidence basis

- **Source-verified**: direct reads of `src/farmbench/**`, `scripts/**`, `tests/**`, `lat.md/*.md`, `README.md`, `CONTRIBUTING.md`.
- **Runtime-probed**: `bun run check`, individual gates, `bun run api:check`, `bun run catalog`, `bun run reference:check`, `bun run bench:tick`, plus grep sweeps. Command output was captured read-only; no artifact was regenerated.
- Fixed seed: `1`; no live model provider invoked.

## Documents

| File | Section 3 step |
|---|---|
| [step-1-search.md](step-1-search.md) | Search across code, scripts, tests, docs |
| [step-2-classification.md](step-2-classification.md) | Concept vs audit-artifact reference |
| [step-3-remove-coupling.md](step-3-remove-coupling.md) | Proposed removal of coupling |
| [step-4-keep-behavior.md](step-4-keep-behavior.md) | User-facing wording, control flow unchanged |
| [step-5-build-artifacts.md](step-5-build-artifacts.md) | Generated manifest / docs output |
| [step-6-validation.md](step-6-validation.md) | Gates and final grep |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |

## Verdict

**Partial isolation.** Runtime code is almost clean, but one production comment in `runner/lifecycle-drivers-environmental.ts` and a hard-coded audit-output allowlist in `scripts/check-file-length.ts` bind the product to audit folders. `lat.md/` keeps many concrete audit-folder paths that should be reworded as capability descriptions. The requested "zero audit-folder references in production paths" cannot be demonstrated while this is analysis-only; the final grep documents exactly what remains and what each proposed fix removes.
