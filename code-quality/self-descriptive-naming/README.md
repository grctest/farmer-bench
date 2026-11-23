# Self-descriptive naming audit — FarmBench

Read-only analysis of identifier naming across FarmBench's simulation, tool, runner, and validity code. This folder documents **proposed** behavior-preserving renames only; no source file, test, config, `lat.md/` doc, manifest, or generated file was changed. All concrete fixes live in [findings-and-fixes.md](findings-and-fixes.md).

## Scope and method

- Grounded first in the non-test design docs (`lat.md/glossary.md`, `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus architecture, simulation, scoring, state, finance, crops, livestock, validity, testing, and navigation docs), `README.md`, and `CONTRIBUTING.md`.
- Adopted a senior-TypeScript "behavior-preserving rename" stance: a rename is complete only when every declaration, call site, export, `lat.md` link, and `// @lat:` backlink moves together; runtime values and public API names stay fixed unless a deliberate decision is documented.
- Every section-4 symbol named by the spec was opened in source and checked against its documented intent. Greps covered `src/farmbench/**` for single letters, `data`/`info`/`value`/`flag`/`temp`/`result` locals, `enabled`-style booleans, and `handle`/`process`/`Impl`-style function names.
- No live model provider was invoked; all probes were local and read-only (types, lint, arch, catalog, api/reference/golden checks, source greps).

## Verdict

**Naming is strong at the published seams and weak in the dense interior.** All section-4 anchors are already effect- or predicate-named: `scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `navSnapshot`, `isSuccessfulEnvelope`/`isFailedEnvelope`, `Money`, and the unit-bearing conversion helpers in `core/units.ts` carry their intent without a comment. The proposed work is therefore a focused interior cleanup, not a re-naming of the public surface:

- normalized `0..1` nutrient ratios in NAV scoring are called `n`, `p`, `k`;
- imagery readings that are fractions are called `vigour`/`moisture`/`nitrogen` (reading `moisture` as a percent is the most likely misuse);
- booleans named `enabled` carry no predicate subject (`DomainCapability.enabled`, `AutomationRuleState.enabled`, `MarketReport.enabled`, `preflightModels(..., enabled)`);
- one function is literally named `result()` with the doc comment "Result.", and another is named `handleParasiteActions` although it returns `null` when it does nothing.

11 findings are recorded: 3 High, 5 Medium, 2 Low, 1 Info (verified working).

## Document index

| Document | Covers | One-line status |
|---|---|---|
| [step-1-flag-vague-names.md](step-1-flag-vague-names.md) | Spec §3.1 | Single letters and `result`-style names found; two are load-bearing enough to be High severity. |
| [step-2-name-by-role-and-unit.md](step-2-name-by-role-and-unit.md) | Spec §3.2 | `n`/`p`/`k` ratios and imagery indices hide their scale; glossary/unit conventions give the target names. |
| [step-3-name-booleans-as-predicates.md](step-3-name-booleans-as-predicates.md) | Spec §3.3 | `enabled` flags need `is*`/`has*` subjects; one is constant `true`, one is a tool-arg boundary that must not move. |
| [step-4-name-functions-by-effect.md](step-4-name-functions-by-effect.md) | Spec §3.4 | `result()` and `handleParasiteActions` name the mechanism, not the outcome. |
| [step-5-complete-the-rename.md](step-5-complete-the-rename.md) | Spec §3.5 | Exact call-site checklist, barrel/API-manifest boundary, `@lat:` backlink rules. |
| [step-6-validation.md](step-6-validation.md) | Spec §3.6 | Recorded command output: types/lint/arch/catalog/reference/golden pass; `bun run check` and full `bun test` blocked by environment. |
| [findings-and-fixes.md](findings-and-fixes.md) | Spec §6 | Severity-ranked F-01…F-11 with Evidence / Effect / Fix and exact file+symbol detail. |

## Cross-cutting naming conventions learned from the design docs

- Money is integer **cents** (`Money`, `navCents`, `profitCents`, `*CentsPerCwt`); never a bare `price` when the unit matters (`lat.md/core-primitives.md#Money and rounding`).
- Units are encoded in names: `nitrogenKgHa`, `waterMm`, `tMinC`, `precipMm`, `windMs`, `relativeHumidityPct`, `daysTo...`, `GDD_FAHRENHEIT_PER_CELSIUS_DAY` (`lat.md/core-primitives.md#Units`, `lat.md/glossary.md`).
- Booleans that gate behavior are predicates: `isBankrupt`, `isRankable`, `isKnownToolCode`, `isSuccessfulEnvelope`, `isFailedEnvelope`, `hasDomain`, `assertNavBreakdownReconciles` (`lat.md/scoring`, `lat.md/error-model`, `lat.md/state-model`).
- Functions are named for what they return or enforce: `scoreFarmRun`, `buildObservation`, `computeNav`, `assertLedgerBalanced`, `forcedLiquidationNav`, `reconcileNavBreakdown` (`lat.md/scoring`, `lat.md/finance`).
- `CONTRIBUTING.md` requires comments to be **enriched, never deleted** when they merely restate a symbol; the proposed fixes enrich the `result()` comment rather than removing it.
- Public API names are pinned by `src/farmbench/api-manifest.json` (currently 1000 exports). None of the proposed renames removes a named export; the one agent-facing caveat (`set_automation`'s `enabled` argument) is documented in step 5.

## Validation summary (baseline, no code changed)

| Check | Result |
|---|---|
| `bun run types` | PASS |
| `bun run lint` | PASS (0 errors; 295 warnings, 1 info) |
| `bun run arch`, `file-size`, `function-size`, `orphans`, `unused-exports`, `floating-promises`, `cycles` | PASS |
| `bun run catalog`, `realities:check`, `checklist:check`, `security`, `methodology:check`, `release-check` | PASS |
| `bun run api:check` | PASS — "public API manifest matches 1000 exports" |
| `bun run reference:check` | PASS — "Reference year verified (3 seeds, 1 fields, 12 scenarios)" |
| `bun test tests/golden` | PASS — 5 pass / 0 fail |
| `bun run check` | BLOCKED after lint: `git ls-files` → "detected dubious ownership" guard in `scripts/check-file-length.ts:21`; with an env-only `safe.directory` override it progressed past all structural gates but the full command exceeded the 10-minute probe window |
| `bun test` (full) | BLOCKED by environment: `/tmp` tmpfs is 100% full; SQLite tests fail with `SQLITE_FULL` and the run timed out |
| `lat check` | FAILS with generic "Check failed" (no detail exposed by the tool); no `lat` CLI binary is installed and `bunx lat.md check` cannot fetch due to full `/tmp` |

Full command output and artifact hashes are in [step-6-validation.md](step-6-validation.md).
