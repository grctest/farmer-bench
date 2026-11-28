# Schema authority reconciliation — re-run audit (current source)

Re-run verdict: **PARTIAL — 3 current findings, 1 previously reported high-severity item fixed and 1 largely resolved.** Dispatch and provider schemas now share a closed key set. Remaining work is structural: a hand-written persisted-state cast, a literal result code off the registered seam, and memoization/aggregation cleanup.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in file such as `api-manifest.json`, `tests/golden/*.json`, or a schema baseline.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (High): dispatch accepted unknown keys the provider schema rejected | **RESOLVED** — `tools/registry.ts:614,622` call `validationSchemaFor(wrapped.domain, true)`; generated tools validate closed at both seams; `tool-schema-parity` 4 pass / 987 expects | [SRC] + [RT] |
| F2 (Medium): three parallel authorities over generated-tool argument keys | **LARGELY RESOLVED** — `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:655` is shared by `VALIDATION_ARG_KEYS` (`registry.ts:418-432`), and `registry/schema-extras.ts:40` now derives from `fallbackArgKeysFor`; two aggregations remain but share primitive key sets | [SRC] |

## Current findings
1. **Medium** — `tests/unit/crossfixes-codes-schema.test.ts` fails: literal `WINDOW_OVERLAP` code emitted by a tool is not on the registered seam. [RT]
2. **Medium** — `persistence/persisted-json.ts#parsePersistedState:82-137` is hand-written and ends in `return value as FarmState`. [SRC]
3. **Low** — duplicate Ajv compile caches in `catalog/validate.ts:20` and `runner/tool-validation.ts:16`. [SRC]

## Confirmed accurate (no fix)
Only one `new Ajv({ allErrors: true, strict: true })` exists (`catalog/validate.ts:18`); sealed-result schemas use `additionalProperties: false`; `bun run catalog` passes with hash `408500d4…`. [SRC] + [RT]

## Document index
`step-1-authority-inventory.md`, `step-2-divergent-key-sets.md`, `step-3-validator-parity.md`, `step-4-consolidation-proposal.md`, `step-5-validation.md`, `findings-and-fixes.md`.
