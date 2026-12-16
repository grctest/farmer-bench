# Catalog provenance register audit

Lens: unsourced or untagged constants cannot reach a published run.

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

## Verdict

The source register is asserted on every catalog load and the bundle hash binds
both registers through `hashCatalogProvenance`. Provisional coverage is not
asserted on load - only the calibration report checks it - and the operator
evidence file-hash verifier has no live caller in the load or publication path.
So an untagged constant can reach a run; only the release calibration step
catches it.

## Sources read

`lat.md/catalog-domains.md#Registers and realism data`,
`lat.md/provenance-integrity.md#Canonical hashing`; code:
`src/farmbench/catalog/source-register.ts`,
`src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/loader.ts`,
`src/farmbench/catalog/operator-evidence-integrity.ts`,
`src/farmbench/catalog/evidence-status.ts`, `scripts/calibration-report.ts`,
`scripts/catalog_lint.ts`.
