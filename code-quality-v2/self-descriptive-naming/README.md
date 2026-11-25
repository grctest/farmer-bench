# Self-descriptive naming — analysis-only audit (v2)

Read-only, source-verified audit of identifier naming in the FarmBench TypeScript repo. **No repository file was changed.** Every proposed rename is described as text in [findings-and-fixes.md](findings-and-fixes.md) for a later, explicitly authorized implementation pass.

## Scope and method

- Followed `code-quality-prompts/04-self-descriptive-naming.md` exactly, with the operator overrides: output root is `code-quality-v2/self-descriptive-naming/`, analysis only, and prior audits used as a light cross-check only.
- Read the focused design docs first: `lat.md/glossary.md`, `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus `README.md`, `CONTRIBUTING.md`, `lat.md/lat.md`, `lat.md/design-decisions.md`, and `lat.md/code-quality-improvements.md`.
- Verified every symbol by opening current source (with retry loops where the mount produced `EIO`) and tracing call sites, `lat.md` wiki links, and exported names. Line numbers in this audit are from the **current** tree and intentionally differ from the earlier audit where files have since changed.

## Documents

| Document | Contents |
|---|---|
| [step-1-flag-vague-names.md](step-1-flag-vague-names.md) | Vague single-letter, generic, and abbreviation candidates by module. |
| [step-2-name-by-role-and-unit.md](step-2-name-by-role-and-unit.md) | Role/unit-bearing renames aligned to the glossary. |
| [step-3-name-booleans-as-predicates.md](step-3-name-booleans-as-predicates.md) | `enabled`-style flags → `is*`/`has*`/`can*`/`should*` predicates. |
| [step-4-name-functions-by-effect.md](step-4-name-functions-by-effect.md) | Functions named by product/effect, plus verification of the section-4 anchors. |
| [step-5-complete-the-rename.md](step-5-complete-the-rename.md) | Call sites, barrels, `api-manifest.json`, wiki links, `@lat:` backlinks, persisted keys. |
| [step-6-validation.md](step-6-validation.md) | Validation plan and behavior-invariance checklist. |
| [validation-evidence.md](validation-evidence.md) | Actual command output and baseline hashes (raw evidence). |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with concrete before/after fixes, split into in-scope findings and out-of-scope blockers. |

## Outcome summary

- Earlier findings **verified fixed** in current source: the NAV soil `n`/`p`/`k` ratios, `result()` → `buildExploitResult` / `carriesRisk`, and all four single-letter locals `t`/`v`/`z`/`p`. They are retained only as reference style (Info).
- Earlier findings **still open** with fresh evidence: `ImageryValues` bare indices, `DomainCapability.enabled`/`present`, `AutomationRuleState.enabled`, `preflightModels(..., enabled)`, Wood `b`/`c`, `handleParasiteActions`, and the `enabled`-only optional seams.
- **New gaps** found in this pass: dispatcher `envelope()` constructor and `ToolEnvelope` locals named `result`; regression-slope `n`/`num`/`den` in `livestock-depth.ts`; `done`/`found`/`changed`/`force`/`temp` locals whose declared name hides their role or type.
- **Validity of results:** the mount produced intermittent `EIO` / `Input/output error` / `CouldntReadCurrentDirectory` faults; `bun run check`, `types`, `lint`, `reference:check`, `api:check`, `bun test`, and all `lat_*` tool calls were blocked. See [validation-evidence.md](validation-evidence.md). These are environment blockers, not code failures, and no check was "fixed" by changing repo state.
