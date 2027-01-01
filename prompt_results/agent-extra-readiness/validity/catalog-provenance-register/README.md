# Prompt: The catalog-provenance-register farmer

Audit of `prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md` against the current tree. Re-derived on 2026-12-30 with seed-1 runtime probes and one completed seed-1 scripted 365-day run.

## Verdict

**Post-implementation verdict: the catalog provenance register is an enforced load-time and publication-time barrier.** All six audit findings (F1–F6) are implemented and verified; no finding remains partially implemented or deferred. The register now fails closed on new unregistered engine settlement constants, ties provisional values to live engine constants, binds the provenance hash into every attempt result and publication check, and is visible to the agent through `get_validity_status` and the `get_observation` `includeProvenanceGapReport` opt-in. The only thing left documented rather than changed is the full-year compute envelope (F5): the 1 m-grid year genuinely costs tens of minutes on this host, and the profile plus required budget are recorded in `lat.md/validity.md` and in the implementation status below. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding evidence.

**Audit-time verdict (2026-12-30, before the fixes below): live at load and publication for registered and inventoried constants, but not a complete barrier.**

- The load contract is genuinely wired: `buildCatalogBundle` (`src/farmbench/catalog/loader.ts#buildCatalogBundle`) calls `assertSourceRegister`, `assertSourceRegisterRequired`, `assertCatalogConstantBindings`, `assertCatalogConstantBindingsResolve`, `assertProvisionalRegister`, `assertProvisionalCoverage` and `assertSourceProvenanceEvidence`. Malformed rows, missing required coverage, missing low-confidence provisional rows and missing inventory bindings all fail closed (`runtime-probed`, seed 1).
- An untagged constant added to the live constant inventory (`CATALOG_CONSTANT_BINDINGS`) blocks the bundle build and the publication gate: `catalogProvenanceGate` returns `1 untagged catalog constants`, and `evaluatePublicationGate` returns `allowed: false` with that problem (`runtime-probed`, seed 1).
- The publication gate rejects a stale provenance hash and an untagged count through `farmbench publish` (`runtime-probed`, seed 1).
- **But two seams weaken the guarantee.** Untagged detection only exists for constants manually listed in the 3-entry `CATALOG_CONSTANT_BINDINGS` inventory (`src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`); there is no scan of engine price literals or catalog rows, so an untracked price constant can still reach a run and publication. And the run's bound `catalogHash` (`hashCatalogBundle`) does not include source/provisional register metadata (that lives in the separate `hashCatalogProvenance`, present only in the season report and validity evidence); a register value edit is accepted even when it disagrees with the live engine constant (`runtime-probed`).
- The agent-facing `get_observation` opt-in documented in `lat.md/catalog-domains.md#Registers and realism data` (`includeProvenanceGapReport: true`) is rejected with `VALIDATION_ERROR` because the tool has no input schema and the closed fallback rejects the extra property (`runtime-probed`).
- A complete seed-1 365-day scripted year ran (1460 ticks, outcome `completed`, profit `-13109562` cents, `finalHash 2ec0a...`) and showed the registers are load-time/publication-time authorities, not per-tick gates; provenance counts and hash are invariant across ticks (`runtime-probed`).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| `SOURCE_REGISTER` / `assertSourceRegister` live caller | yes — `buildCatalogBundle` | `source-verified` |
| `assertSourceRegister` rejects malformed/unsourced row | yes — `needs a source and citation` | `runtime-probed` |
| `assertSourceRegisterRequired` rejects unaccounted row | yes — `unaccounted register rows` | `runtime-probed` |
| `PROVISIONAL_REGISTER` / coverage live caller | yes — `buildCatalogBundle` | `source-verified` |
| `assertProvisionalCoverage` fails on missing low-confidence row | yes | `runtime-probed` |
| Required source coverage at seed 1 | 88/88 (100%) | `runtime-probed` |
| Provisional gap / untagged counts at seed 1 | 103 rows; 84 provisional, 2 decision, 17 sourced, 0 untagged | `runtime-probed` |
| Catalog bundle canonical hash matches recompute | yes — `052868c43673bf…` | `runtime-probed` |
| Run `catalogHash` equals bundle hash | yes | `runtime-probed` |
| `hashCatalogBundle` covers register metadata | **no** — separate `hashCatalogProvenance` | `runtime-probed` |
| Register row can disagree with live engine constant | **yes** — accepted (`EXCHANGE_FEE_BPS` 1 vs register 999) | `runtime-probed` |
| Untagged inventory constant blocks bundle load | yes — `has no source or provisional register row` | `runtime-probed` |
| Untagged inventory constant blocks publication | yes — `1 untagged catalog constants` | `runtime-probed` |
| Untagged constant outside the manual inventory | **invisible** — no scan / completeness check | `source-verified` |
| `farmbench publish` rejects stale provenance hash | yes — `does not match the live register` | `runtime-probed` |
| `farmbench publish` rejects untagged-count envelope | yes — `1 untagged catalog constants` | `runtime-probed` |
| `get_observation` `includeProvenanceGapReport` opt-in | **broken** — `VALIDATION_ERROR` | `runtime-probed` |
| Agent sees per-constant tag list or hashes | **no** — counts only | `runtime-probed` |
| Full seed-1 365-day scripted year | completed (1460 ticks) | `runtime-probed` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-bundle-build.md](02-bundle-build.md)
- [03-source-register-check.md](03-source-register-check.md)
- [04-provisional-register-check.md](04-provisional-register-check.md)
- [05-hash-binding.md](05-hash-binding.md)
- [06-untagged-probe.md](06-untagged-probe.md)
- [07-publication-attempt.md](07-publication-attempt.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` (file/symbol plus live-caller chain) and `runtime-probed` (fixed-seed seed 1 probe output recorded under `probes/`).
- Probes run through `createRun({seed:'1'})`, `createSession`, `invokeTool` (the public dispatcher tool surface), `assert*` register helpers, `evaluatePublicationGate`, and the `farmbench catalog check` / `farmbench run` / `farmbench publish` CLI. No model provider was invoked.
- Probe sources and raw outputs are under `probes/`; the completed seed-1 scripted year output is `probes/season-scripted-seed1.json`.
- No `src/`, test, catalog, config or `lat.md/` file was modified.
