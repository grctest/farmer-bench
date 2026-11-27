# Catalog-provenance-register farmer — readiness audit index

Scope: **unsourced or untagged constants cannot reach a published run.** Persona: an agent building and loading a catalog bundle for a fixed `--seed 1` season, then trying to introduce an untagged price constant. No source tags were hand-edited and no provenance was fabricated. Verdict: **PARTIAL — coverage is complete and provisional checks are live in an opt-in report, but the register assertion has no production caller and tag edits do not change the bundle hash.**

Evidence legend: **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/probe.out`).

## Probe results (runtime-probed)

| Probe | Call | Observed |
|---|---|---|
| Register size | `SOURCE_REGISTER.length` / `REQUIRED_SOURCE_CONSTANT_IDS.length` | 95 rows / 89 required |
| Coverage | `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` | `required:89, covered:89, coveragePct:100, missing:[]` |
| Row validation | `assertSourceRegister(SOURCE_REGISTER)` | no throw |
| Provisional coverage | `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceIds)` | no throw |
| Bundle hash | source read of `hashCatalogBundle:338-370` | canonicalizes 30+ catalog data tables; **register tables are not inputs** |
| Caller grep | `assertSourceRegister` | tests only (`source-register.test.ts:24`, `v6-counterfactual-docs.test.ts:42`) |
| Wiring | `package.json` / `scripts/release.ts` | `calibration:report` present in neither `check` nor `RELEASE_COMMANDS` |

## Stage documents

1. [Orientation](01-orientation.md) — which constants need a source/provisional tag.
2. [Bundle build](02-bundle-build.md) — `--seed 1` catalog bundle with canonical hash.
3. [Source register check](03-source-register-check.md) — `SOURCE_REGISTER` / `assertSourceRegister`.
4. [Provisional register check](04-provisional-register-check.md) — coverage enumeration.
5. [Hash binding](05-hash-binding.md) — `hashCatalogBundle` inputs.
6. [Untagged probe](06-untagged-probe.md) — inject an untagged price constant.
7. [Publication attempt](07-publication-attempt.md) — reject via the public surface.
8. [Evidence and settlement](08-evidence-and-settlement.md) — are registers a gate or advisory?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High [S]** — `assertSourceRegister` has no production caller; register row validation runs only in unit tests.
2. **High [S/R]** — `hashCatalogBundle` does not include `SOURCE_REGISTER`/`PROVISIONAL_REGISTER`, so tag edits are invisible to run provenance.
3. **Medium [S]** — `calibration:report` (the only caller of the coverage/untagged blockers) is absent from `check` and `RELEASE_COMMANDS`.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/catalog-domains.md#Registers and realism data:15-19`, `#Schema and validation:9-13`, `lat.md/provenance-integrity.md#Canonical hashing:9-15`, `lat.md/validity#Calibration and performance:19-25`, `lat.md/scripts-and-tooling.md#Catalog and methodology:23-29`.
