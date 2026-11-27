# Schema authority reconciliation — audit index

Analysis-only audit of single ownership over tool arguments, catalog values, result codes, and persisted JSON. No code was changed.

## Evidence basis

- **Source-verified**: `runner/tool-validation.ts`, `catalog/validate.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`, `persistence/persisted-json.ts`, `engine/state/invariants.ts`, `runner/results.ts`, plus cited `lat.md` sections.
- **Runtime-probed**: `bun run catalog`, `bun test tests/unit/crossfixes-codes-schema.test.ts` (4 pass / 0 fail), `bun run types`, `bun run check` (partial), `node_modules/.bin/lat check`.

## Documents

| File | Step |
|---|---|
| [step-1-authority-inventory.md](step-1-authority-inventory.md) | Authority inventory |
| [step-2-divergent-key-sets.md](step-2-divergent-key-sets.md) | Divergent key sets |
| [step-3-validator-parity.md](step-3-validator-parity.md) | Validator parity |
| [step-4-consolidation-proposal.md](step-4-consolidation-proposal.md) | Consolidation proposal |
| [step-5-validation.md](step-5-validation.md) | Validation |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Ajv ownership is genuinely consolidated; argument-key ownership is not.** There is exactly one `new Ajv(...)` in the project (`{ allErrors: true, strict: true }`), and tool-arg, catalog, and sealed-result validation all compile through it. However, three separate authorities enumerate tool argument keys (`VALIDATION_ARG_KEYS`, `fallbackArgKeysFor`, per-tool hand-written `inputSchema`), and dispatch validates generated tools with an *open* schema while the provider projection advertises a closed one. Persisted state uses hand-written structural checks ending in an unchecked cast. Codes are consistent and covered by a passing test.
