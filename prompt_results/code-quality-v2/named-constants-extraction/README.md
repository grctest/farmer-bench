# Named-constants extraction — read-only audit (re-run 2026-11-28)

Re-run of the literal-extraction audit against current source. No literal was changed; every extraction is a proposal in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer extracting constants without changing any value, computation or architecture boundary. Grounding docs read first: `lat.md/design-decisions.md`, `lat.md/core-primitives.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/error-model.md`, `README.md`, `CONTRIBUTING.md`, plus the full non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step1-find-meaningful-literals.md](step1-find-meaningful-literals.md) | Find meaningful literals |
| [step2-check-existing-owner.md](step2-check-existing-owner.md) | Check for an existing owner |
| [step3-extract-in-place.md](step3-extract-in-place.md) | Extract in place with Purpose/Owner/Sync |
| [step4-keep-frozen-values-frozen.md](step4-keep-frozen-values-frozen.md) | Keep frozen values frozen |
| [step5-update-documentation.md](step5-update-documentation.md) | Add backlinks / narrow links |
| [step6-validation.md](step6-validation.md) | `types` / `lint` / `check` / `reference:check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked extractions + resolved items |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**One extraction landed; three remain.** `catalog/crops.ts` now references the frozen `DAYS_PER_CROP_YEAR` owner instead of literal `365`, so the K-01 crops half is resolved. `engine/agronomy.ts` still uses literal `365` and a literal 21-day spray-drift window; the 128-character seed cap and the 24 h/day / 40-acre catalog literals are still duplicated. Frozen anchors remain intact. [source-verified]

## Evidence labels

- **[source-verified]** — direct read of `src/` and `lat.md/` on 2026-11-28.
- **[runtime-probed]** — `tsc --noEmit`, `biome check`, `lat check`.
- **[committed-artifact]** — `lat.md/design-decisions.md`, `lat.md/core-primitives.md`, `scripts/` config.

## Blockers

`bun` not installed → `bun run types/lint/check/reference:check` not executed. Fixed seed `--seed 1`; no live model provider.
