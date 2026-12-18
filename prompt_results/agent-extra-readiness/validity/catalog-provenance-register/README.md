# Catalog provenance register audit

Lens: **unsourced or untagged constants cannot reach a published run.**

This is a static audit (no tests, benchmarks or season simulations were run, per the
runner brief). Evidence is file/symbol-level with live-caller chains; the fixed-seed
season chain is cited rather than executed.

## Verdict

The register system is a *self-consistent static inventory*, not an enforcement
boundary. The catalog bundle hash does bind the register contents
(`hashCatalogBundle` includes `hashCatalogProvenance`), so editing a register row
changes every run's `catalogHash`. But nothing derives the constants a run actually
uses from the catalog or engine and compares them with the register:

- an untagged constant (catalog JSON value, engine literal, or realism rule) passes
  every load check, the bundle hash, and the publication gate;
- `PROVISIONAL_REGISTER` is not validated at load, and coverage is asserted only in
  the release calibration script;
- the publication gate never consults catalog provenance; `ValidityEvidence` has no
  such section;
- the operator-evidence file hash verifier has no live caller;
- the register projection cannot report `untagged`, because its id set is the union
  of register ids and the required set, and the required set must already be a
  subset of the register at load.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Bundle build | [02-bundle-build.md](02-bundle-build.md) |
| 3 Source register check | [03-source-register-check.md](03-source-register-check.md) |
| 4 Provisional register check | [04-provisional-register-check.md](04-provisional-register-check.md) |
| 5 Hash binding | [05-hash-binding.md](05-hash-binding.md) |
| 6 Untagged probe | [06-untagged-probe.md](06-untagged-probe.md) |
| 7 Publication attempt | [07-publication-attempt.md](07-publication-attempt.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Fixed-seed season chain (static)

`farmbench season --seed 1` → `src/farmbench/season/cli.ts#runSeasonCli` →
`src/farmbench/season/orchestration.ts#orchestrateSeason` →
`src/farmbench/season/attempt.ts#executeAttempt` →
`src/farmbench/engine/facade.ts#createRun` →
`src/farmbench/catalog/loader.ts#loadCatalogBundle` →
`src/farmbench/catalog/loader.ts#buildCatalogBundle`.

The 365-day horizon is `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` backed by
`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` (365) and
`TICKS_PER_CROP_YEAR` (1,460).

## Sources read

Design docs: root `README.md`, and the non-test `lat.md` docs, with particular focus
on `lat.md/catalog-domains.md` (§Registers and realism data),
`lat.md/provenance-integrity.md` (§Canonical hashing, §Cross-linking),
`lat.md/catalog.md`, `lat.md/catalog-loaders.md`, `lat.md/validity.md`,
`lat.md/validity-evidence.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`,
`lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/runner-internals.md`,
`lat.md/marketing-channels.md`, `lat.md/precision-agronomy.md`.

Code: `src/farmbench/catalog/{source-register,provisional,loader,evidence-status,economics,operator-evidence-integrity}.ts`,
`src/farmbench/validity/{catalog-provenance,publish-gate,gates,calibration,calibration-coverage,evidence}.ts`,
`src/farmbench/engine/{observe,markets,machinery,market-sale-paths,animal-enterprises,perennial-blocks,soil,weather}.ts`,
`src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/season/{reports,attempt}.ts`, `src/farmbench/engine/facade.ts`,
`scripts/{calibration-report,catalog_lint,release}.ts`, plus the catalog JSON under
`src/farmbench/catalog/data/`.
