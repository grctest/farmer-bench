# Verification

Re-derived on 2026-12-30 against the current `src/` and `lat.md/` tree, with seed-1 runtime probes and one completed seed-1 scripted year.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller traced |
|---|---|---|---|---|
| `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` | yes | yes | yes | `buildCatalogBundle` |
| `src/farmbench/catalog/source-register.ts#assertSourceRegister` | yes | yes | yes | `buildCatalogBundle` |
| `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` | yes | yes | yes | `buildCatalogBundle`, `animal-enterprises.ts` |
| `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage` | yes | yes | yes | `buildCatalogBundle` |
| `src/farmbench/catalog/loader.ts#hashCatalogBundle` | yes | yes | yes | `buildCatalogBundle`, `difficulty.ts`, `public/catalog.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | `registry.ts#fallbackInputSchema` |
| `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS` | yes | yes | yes | `buildCatalogBundle`, `catalogProvenanceRegister` |
| `src/farmbench/validity/catalog-provenance.ts#catalogProvenanceRegister` | yes | yes | yes | `get_validity_status`, `evaluatePublicationGate` |
| `src/farmbench/validity/gates.ts#catalogProvenanceGate` | yes | yes | yes | `evaluatePublicationGate` |
| `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` | yes | yes | yes | `farmbench validity` / `publish` |
| `src/farmbench/runner/results.ts#ResultProvenanceSchema` | yes | yes | yes | `buildResultProvenance` / result validation |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/catalog-domains.md#Registers and realism data` | yes |
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |
| `lat.md/provenance-integrity.md#Cross-linking` | yes |
| `lat.md/catalog.md#Catalog bundle` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/tool-catalog.md#Observation and memory` | yes |

## Seed-1 runtime probes

| Probe | Purpose | Result |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts/.out` | Orientation via `get_observation` / `get_validity_status` | counts only; opt-in gap report `VALIDATION_ERROR` |
| `probes/probe-02-bundle-and-registers.seed1.ts/.out` | Bundle build + valid/fail-closed register checks | bundle hash `052868…`; malformed/untagged rows throw |
| `probes/probe-03-hash-binding.seed1.ts/.out` | What `hashCatalogBundle` / `hashCatalogProvenance` bind | bundle hash ignores register edit; register value edit accepted |
| `probes/probe-04-untagged-injection.seed1.ts/.out` | Inject untagged inventory constant | bundle build and publication gate fail closed |
| `probes/probe-05-publication-attempt.seed1.ts/.out` + `publish-*.out` | Public CLI publication attempts | stale hash and untagged counts rejected |
| `probes/probe-06-season-evidence.seed1.ts/.out` | Tick-time provenance and timing | provenance stable across ticks; ~2.1 s/phase |
| `probes/season-scripted-seed1.json` | Completed seed-1 365-day scripted year (1460 ticks) | completed, profit `-13109562` cents |

## Commands run

- `bun src/farmbench/cli.ts catalog check` → catalog hash `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`, provenance `7b4dd9e89c439b16160d70c412924f450d52846043064c4557f52613ff11ed73`.
- `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → completed 1460 ticks.
- `bun src/farmbench/cli.ts publish probes/evidence-*.json` → exit 1 with the expected provenance reasons.
- The probe scripts above, run with Bun 1.5.0.

## Summary

- Anchors checked: 12; missing: 0; unexported: 0.
- `lat.md` references unresolved: 0.
- Runtime probes executed: 6 plus CLI publication attempts and one completed 365-day scripted year.
- No `src/`, test, catalog, config or `lat.md/` files were modified.
- Blockers: none for report completion; the full 365-day dispatcher run costs ~52 minutes, so it was executed once rather than per probe.

## Post-implementation verification (2027-01-01)

Re-run against the fixed tree after implementing F1–F6. Commands and recorded results:

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-01-orientation.seed1.ts` | reproduce fixed state: `observationWithGapOptIn.code = "OK"`, `hasProvenanceGapReport = true`; `validityStatusExposesHashes = true`; `validityStatusExposesConstantList = true` |
| `bun prompt_results/.../probes/probe-02-bundle-and-registers.seed1.ts` | exit 0; bundle hash `6e686015e74b…`; all fail-closed register assertions still throw as audited |
| `bun prompt_results/.../probes/probe-03-hash-binding.seed1.ts` | exit 0; `registerValueEdit.buildStillAccepted = { threw: true, error: "constant inventory EXCHANGE_FEE_BPS register value 999 does not match the live engine constant 1" }` |
| `bun prompt_results/.../probes/probe-04-untagged-injection.seed1.ts` | exit 0; untagged inventory injection still blocked at build and publication gate |
| `bun prompt_results/.../probes/probe-06-season-evidence.seed1.ts` | exit 0; 4 phases in 14,096 ms (≈3,524 ms/phase); provenance hash/counts stable across ticks |
| `bun src/farmbench/cli.ts publish prompt_results/.../probes/evidence-stale-provenance.json` | exit 1; `catalogProvenanceProblems: ["catalog provenance hash does not match the live register"]` |
| `bun test tests/unit/catalog/source-register.test.ts` | 13 pass, 1 pre-existing failure (`keeps source confidence and retrieval gaps explicit`: `withUrl` is 0 after a concurrent shared-tree edit to `source-register.ts`) |
| `bun test tests/unit/validity/catalog-provenance.test.ts` | 9 pass, including the new publish-gate attempt-hash rejection test and `standing === 'gate'` |
| `bun test tests/unit/runner/results.test.ts` | 17 pass |
| `bunx biome check <touched files>` | no errors; 1 pre-existing warning (`rerunFailed` optional chain in `publish-gate.ts`) |
| scoped `tsc --noEmit` over the touched files (`/tmp/tsconfig.catprov.json`) | exit 0, no diagnostics |
| `lat check` / `lat check md` | pre-existing tree-wide errors only (e.g. missing `STRICT_RELEASE_GATE_IDS`/`ValidityGateId` symbols); no broken link from any file edited here |

Bounded manual probe of the new attempt hash check (`evaluatePublicationGate` with a live `catalogProvenance` projection and an `--attempts` manifest whose `runConfigIdentity.catalogHash` is stale) returned `catalogProvenanceProblems: ["attempt r1 catalog hash does not match the live bundle"]`.

The audit-time probe outputs under `probes/` were left untouched; the post-implementation results above are recorded here instead.
