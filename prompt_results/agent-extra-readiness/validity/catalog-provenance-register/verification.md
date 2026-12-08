# Verification - catalog-provenance-register

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days
  (shared brief). The prompt's `--seed 1` suggestion was not executed.
- **Runtime: not re-probed.** No dispatcher probe was authorized; `bun test`, the check
  chain, a model provider and the lat CLI were not run.

## What was verified

- `SOURCE_REGISTER` and `PROVISIONAL_REGISTER` exist and are populated
  (`source-register.ts:63`, `provisional.ts:53`).
- `assertSourceRegister` is called on the bundle-build path (`loader.ts:339`) and by
  `scripts/catalog_lint.ts:16`.
- `assertProvisionalCoverage` is called only by `scripts/calibration-report.ts:1264`.
- `hashCatalogProvenance` is hashed into `hashCatalogBundle` (`loader.ts:435`) and stored on
  the season report (`reports.ts:198`, `:331`).
- `assertSourceRetrievalEvidence` and `assertSourceProvenanceEvidence` have no caller outside
  `source-register.ts`.
- `get_observation` exposes `evidenceStatusSummary` always and `provenanceGapReport` only on
  request (`tools/registry/observe.ts:343-346`).

## What was not verified

- No catalog was mutated and no bundle was built at runtime (no bash / no runtime probe).
  The untagged-constant conclusion is a source-arithmetic argument: every check that could
  reject it iterates the register or the required-id list, and no code maps catalog ids to
  register ids.
- No 365-day season was executed, so the economic result is not assessed.

## rg queries used

- `hashCatalogBundle|SOURCE_REGISTER|PROVISIONAL_REGISTER|assertSourceRegister|assertProvisionalCoverage|assertProvisionalRegister`
  over `src/` and `scripts/`.
- `assertSourceRetrievalEvidence|assertSourceProvenanceEvidence|untaggedProvisional|provenanceEvidenceFor|retrievalEvidenceFor|aggregateCoverage|summarizeProvenance`
  over `*.ts`.
- `provenance|provisional|untagged|source-register|SOURCE_REGISTER` over `src/farmbench/tools`.
- `provenance|provisional|source register|sourceRegister|untagged` over `engine/observe*.ts`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| Registers validated on load | source-verified (`loader.ts:339`) |
| Provenance hash folded into bundle hash | source-verified (`loader.ts:435`) |
| No catalog-to-register coverage check | source-verified (exhaustive rg + call-site reads) |
| Untagged constant not blocked | source-verified (negative-space argument) |
| Season report provenance drift check | source-verified (`reports.ts:331`) |

## Enhancement pass

Re-derived every material claim from current source with read/grep only (no bash, no runtime).

Re-verified:
- `buildCatalogBundle` register checks: `src/farmbench/catalog/loader.ts:339-348`; provenance hash `:329-335`; bundle hash `:401-436`.
- `assertProvisionalCoverage`: `provisional.ts:965-975`; sole non-test caller `scripts/calibration-report.ts:1264`.
- Dead register-evidence assertions: `source-register.ts:1742, 1784` (zero callers).
- Season report provenance: `reports.ts:198, 316-335`; season CLI passes no validity: `season/cli.ts:275`.
- Observation opt-in: `tools/registry/observe.ts:322-346`.

Corrected: none. New: NEW-01 - `evidenceStatusFor` maps an unknown constant to `'provisional'` (`evidence-status.ts:50-52`).

Could not re-verify: any runtime catalog build or 365-day season (no dispatcher probe authorized); runtime not re-probed.

Evidence classes: source-verified 6 (CPR-01..05, NEW-01); committed-artifact 0; runtime-probed 0; historical 0.
