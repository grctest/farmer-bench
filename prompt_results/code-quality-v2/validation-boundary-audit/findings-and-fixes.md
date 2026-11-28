# Findings and fixes — validation boundary audit (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## V1 — HIGH — closed generated-tool schema has an incomplete key catalog

**Evidence (source-verified + runtime-probed):** `src/farmbench/tools/registry.ts:608-630` now passes `validationSchemaFor(wrapped.domain, true)` for every generated tool, adding `additionalProperties: false`; `:824-829` documents "Every non-placeholder tool now has a closed schema". But `ALL_TOOL_ARG_KEYS` (consumed at `:418-420`) is missing `enforcePayback`, which `src/farmbench/tools/registry/wildlife.ts:122` reads and `:109` advertises. `bun test tests/unit/tools/schema-handler-parity.test.ts` fails at `:247` with `+ "enforcePayback"` in the missing-key set (8 pass, 1 fail). The full test run recorded many `Expected: "OK" / Received: "VALIDATION_ERROR"` mismatches in dispatcher, processing-fixes and manure-fixes suites.

**Exact fix:** add `enforcePayback` to `ALL_TOOL_ARG_KEYS`, re-run `tests/unit/tools/schema-handler-parity.test.ts` and `tests/unit/tools/tool-arg-keys.test.ts`, then reconcile remaining failing fixtures against the closed schemas (never by loosening `additionalProperties: false` or accepting previously rejected values). Add a fixed-seed assertion that the advertised `enforcePayback` argument is accepted. Also correct `lat.md/code-quality-improvements.md:32,35`, which still says generated dispatch is "closed only where a complete per-tool key catalog exists" — current code closes every generated tool, which is why the incomplete catalog now rejects valid keys.

## V4 — MEDIUM — aggregate and test gates are red

**Evidence (runtime-probed):** `bun run catalog` EXIT=0, but `bun run check` EXIT=1 at `file-size`, `bun test` timed out at 900 s with 23 failures, and `bun run reference:check`/`bun run golden` are red for separate reasons. Boundary suites `tool-arg-keys` (7 pass) and `core/errors` (4 pass) are green.

**Exact fix:** resolve the size ratchets and source regressions owned by the other audits, then re-run `bun run catalog`, `bun test`, `bun run check`, and `lat check`. Do not change physics, calibrated values or golden fixtures to reach green.

## V2 — MEDIUM — provider payloads are shape-checked at parse, schema-checked only at dispatch

**Evidence (source-verified):** `src/farmbench/providers/prompt.ts:693-733` validates JSON syntax, object shape, non-empty `name` and object `args` but applies no Ajv schema; `src/farmbench/runner/dispatcher.ts:1203-1228` applies the registry schema before any handler. `lat.md/error-model.md:35-39` describes provider payloads as validated against a closed schema at the boundary.

**Exact fix:** prefer a documentation correction — say provider payloads are shape-checked at parse and schema-checked at dispatch. Adding a second schema check at parse would duplicate validation and could change retry/round-accounting semantics; do not do it without operator sign-off.

## V3 — LOW — persisted reads use a load-bearing shape check, not a closed schema

**Evidence (source-verified):** `src/farmbench/persistence/persisted-json.ts:82-137` checks clock/finance/ledger/arrays and ends with `return value as FarmState`; it does not enumerate every `FarmState` field. Tamper detection comes from the stored `state_hash` re-derived on read. `bun run catalog` and the persisted-data probes are green.

**Exact fix:** none required; do not copy the full engine schema here (it would drift from `FarmState`). If stronger guarantees are desired, add rules to `assertStateInvariants`, which already runs on snapshot reads.

## Resolved since the previous audit

- **MEDIUM — generated tools without required-arg groups use an open validation schema:** **resolved in source** (`registry.ts:614,622` now pass `closed=true`), but it introduced V1 (incomplete key catalog). Do not revert to the open schema.
- **LOW — rolled-back batch returns `ok: true` envelopes for reverted calls:** **resolved in source** (`dispatcher.ts:1727-1739` flips them to `ok:false`/`rejected` with a rollback marker; `:1715-1718` caches no idempotency entries on failed batches).
- **LOW — provider payload parse checks and persisted shape check:** confirmed deliberate; no code change. Only the documentation wording (V2) remains.
