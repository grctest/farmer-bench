# Public API surface hygiene — re-run audit (current source)

Re-run verdict: **PARTIAL — 2 current findings, 2 previously reported items fixed.** Both prior structural findings (ops-surface omission gate, provider/dispatch schema mismatch) are now implemented. The remaining items are a live manifest drift and stale documentation counts. The surface itself is clean: no internal primitive leaks and the discriminated envelope is intact.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from `api-manifest.json`, `tests/golden/*.json`, `scripts/file-size-baseline.json`, etc.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (Medium): ops-surface deletion could ship unnoticed | **RESOLVED** — `scripts/check-api-barrels.ts:44,65-70` now computes `opsMissing` (root names absent from `ops-surface.ts`) and fails on it; `bun run api:barrels` passes | [SRC] + [RT] |
| F2 (Medium): provider schema closed but dispatch schema open for generated tools | **RESOLVED** — `src/farmbench/tools/registry.ts:614,622` now call `validationSchemaFor(wrapped.domain, true)`; the comment at `:824` is accurate | [SRC] + [RT] (`tool-schema-parity` 4 pass / 987 expects) |

## Current findings
1. **Medium** — manifest out of date: committed `api-manifest.json` pins **1,008** exports [ART] while live `api:barrels` reports **1,011** root exports [RT]; `bun run api:check` fails. [RT] + [ART]
2. **Low** — stale doc counts/descriptions: `lat.md/api-barrels.md:13,31` still say "fourteen public facets" (source has 11) and `api:check` passes; `lat.md/code-quality-improvements.md:41` still pins 1,008; `lat.md/public-api.md:7` still says "two routers". [SRC]

## Confirmed accurate (no fix)
- No internal primitive in the manifest (`ProviderSemaphore`, `commitSessionPhase`, `canonicalStringifyCached`, `sharedAjv`, `snapshotSessionGrid`: 0 matches). [RT]
- `dispatcher.ts#ToolEnvelope`, `#ToolFailureData`, `#isSuccessfulEnvelope`, `#isFailedEnvelope` remain correct discriminated unions. [SRC]

## Document index
- `01-inventory-exports.md`, `01b-barrel-to-manifest-comparison.md`, `02-check-grouping.md`, `03-discriminated-results.md`, `04-hide-internals.md`, `05-regenerate-and-document.md`, `06-validation.md`, `findings-and-fixes.md`.
