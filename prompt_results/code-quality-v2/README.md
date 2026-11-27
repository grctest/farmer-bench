# FarmBench code-quality-v2 analyses

This folder holds a fresh, source-verified set of **analysis-only** code-quality audits for FarmBench, one per prompt in `code-quality-prompts/`. Each audit was performed against the **current** code; the earlier `code-quality/` reports were used only as a light cross-check. No source, test, config, `lat.md/`, README, or generated file was changed — every proposed fix is recorded as text in the corresponding `findings-and-fixes.md`.

| # | Prompt | Report folder | Headline remaining gaps |
|---|---|---|---|
| 01 | lat-md-backlink-coverage | [lat-md-backlink-coverage/](lat-md-backlink-coverage/) | 4 lifecycle anchors with no own `@lat:`; 30 zero-backlink modules linked into by prose; 54 doc-named exports invisible to symbol navigation. Prior broken `#symbol` links are fixed. |
| 02 | comment-purpose-owner-sync | [comment-enrichment/](comment-enrichment/) | Truncated comment in `validity/exploits.ts:142`; `CANONICAL_VERSION` boilerplate; hundreds of templated restatements; docs-coverage gate unwired. |
| 03 | documentation-state-reconciliation | [documentation-state-reconciliation/](documentation-state-reconciliation/) | Stale profit figures in README and two docs (Critical); V1–V9 vs authoritative V10 in four passages; golden gate unwired. |
| 04 | self-descriptive-naming | [self-descriptive-naming/](self-descriptive-naming/) | Unit-free `ImageryValues` indices feeding physics multipliers; `DomainCapability.enabled`/`present` ambiguous. |
| 05 | named-constants-extraction | [named-constants-extraction/](named-constants-extraction/) | Frozen `365` re-inlined at ~100 sites; `1460`/`4` inline; sprayer envelope divergent (25 soft vs 40 hard). |
| 06 | function-size-refactor | [function-size-refactor/](function-size-refactor/) | All 19 previously planned helpers absent; three functions within ~20 lines of the 800-line gate; three bee RNG draws missed by prior plan. |
| 07 | file-size-modularization | [file-size-modularization/](file-size-modularization/) | 12 files over 1,500 lines baselined at exact size so no split ever landed; `dispatcher.ts` (1,648) gates the published API. |
| 08 | untested-logic-coverage | [untested-logic-coverage/](untested-logic-coverage/) | `firstOrThrow` fail-loud branch, half-even non-tie branches, and canonical typed rejections untested; 34/35 properties unseeded. |
| 09 | test-spec-alignment | [test-spec-alignment/](test-spec-alignment/) | 3 dangling `@lat:` test-spec targets break `lat check`; 365 unlinked `describe` groups; one over-broad P0 spec. |
| 10 | type-contract-hardening | [type-contract-hardening/](type-contract-hardening/) | 34 inline `errorMessage` duplications; 156/522 test files lack a contract block; field casts in `dispatcher.ts#envelope()`. |
| 11 | architecture-boundary-repair | [architecture-boundary-repair/](architecture-boundary-repair/) | Gate's `layerFor` cannot classify `persistence`/`validity`/root files; gate still scans `engine/**` only; 13 upward source edges remain. |
| 12 | determinism-comparability-guard | [determinism-comparability-guard/](determinism-comparability-guard/) | CLI seed defaults to `random`; `manage_work_windows:enable` caches day-1 flags from constant `'farmbench'`; Night-close parity not bit-exact. |
| 13 | immutability-discipline | [immutability-discipline/](immutability-discipline/) | Immutability is convention-only; `snapshot()` exposes shared `clock`; `completedClock` shares pre-tick clock. |
| 14 | error-model-consistency | [error-model-consistency/](error-model-consistency/) | 34 inline extractors bypass `errorMessage`; unbounded attempt-level harness messages; doc/wire drift on raw tool codes. |
| 15 | async-correctness | [async-correctness/](async-correctness/) | `attemptContentHash` seals wall-clock-dated `archivePath`/digest/stacks; double timeout wrappers; raw message used as `errorCode`; three bare `catch {}`. |
| 16 | validation-boundary-audit | [validation-boundary-audit/](validation-boundary-audit/) | ~20 catalog loaders bypass `readCatalogJson`; malformed native provider calls silently dropped; generated-tool dispatch uses open schema. |
| 17 | prompt-analysis-isolation | [prompt-analysis-isolation/](prompt-analysis-isolation/) | Prior fix hard-coded `AUDIT_OUTPUT_PREFIXES` into `check-file-length.ts`; audit-plan link in `environmental-systems.md`; ~20 literal audit paths in readiness docs. |
| 18 | hot-path-performance | [hot-path-performance/](hot-path-performance/) | `canonicalHashCached` is a no-op; `get_observation` bypasses its cache; bench gates fail open; `createSession` mutates state in place. |
| 19 | public-api-surface-hygiene | [public-api-surface-hygiene/](public-api-surface-hygiene/) | Prior defects verified fixed (manifest matches barrels at 1,007 exports); only Low/Info remain — "Generated" barrels have no generator; README names wrong barrel. |

## Cross-cutting themes

These recur in multiple reports and are the best candidates for coordinated fixes:

1. **Prior fixes are often partial or absent.** The v1 analyses flagged issues that were reportedly implemented, but several are not present in current source: 19 planned function-extraction helpers (06), 12 planned file splits (07), the comment triage (02), and the `errorMessage` consolidation (10, 14). The API/manifest workstream (19) is the notable exception that is genuinely landed.
2. **`errorMessage` centralization** appears independently in 10 and 14 as the same 34 inline extractions — a single fix closes findings in both lenses.
3. **Sealing and reproducibility** appear in 12 and 15: `attemptContentHash` includes wall-clock-dated archive paths/digests and error stacks, and the CLI seed defaults to `random`.
4. **Caching depends on unenforced immutability.** `canonicalHashCached` is a no-op and the observation cache is half-wired (18), while state immutability is only conventional and cache keys are identity/reference-based (13).
5. **Gates that fail open or are unwired.** `check-docs-coverage.ts` is not in `bun run check` (02), the architecture gate scans only `engine/**` (11), bench gates fail open (18), and file/function-size baselines pin files at their current oversized length (06, 07).
6. **Test-suite health blocks certification.** Three dangling test-spec backlinks break `lat check` (09), a contract test still fails in isolation (03, 08), and most property tests lack replayable seeds (08).

## Scope and validation notes

- All reports are **analysis only**: no repository file outside `code-quality-v2/` was created, edited, renamed, or deleted. Proposed changes live solely in `findings-and-fixes.md` and per-step documents.
- Prompts 01–09 gathered some read-only command evidence before the resource constraint was introduced; prompts 10–19 were performed as **pure read-only code review** (Read/Grep/Glob plus the fast `lat_*` lookup tools), with command-based validation intentionally omitted per operator instruction. Where a report includes benchmark or hash "before/after" figures, they are clearly labelled source-derived projections, not measured results.
- There is no `lat` CLI binary on `PATH` in this environment; `lat_*` tools were used for direct lookups where needed.
