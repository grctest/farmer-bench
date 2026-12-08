# Verification

## What was verified

- `validateToolArgs` normalizes, enforces `dry_run` admission, applies the strict-schema opt-in, and returns structured Ajv issues (source-verified).
- `normalizeToolArgKeys` mirrors snake to camel without overwriting or deleting, and handles `lot_id` and numeric `quantity` (source-verified).
- `classifyToolError` separates validation, domain and harness faults; `toolStatusForCode` derives status (source-verified).
- `isToolAvailableInPhase` normalizes phase names and codes (source-verified).
- `fallbackInputSchema` is closed per tool; `validationSchemaFor` is closed over the global union (source-verified).

## What was not verified

- No runtime probe: no dispatcher probe authorized, no tests, no model provider, no lat CLI. No tool was invoked and no fuzzed payload was actually sent.
- The full tool registry was not enumerated at runtime; findings are structural, from the registry construction code.
- `SCH-01` and `SCH-02` are proven by source, not by an executed call.
- Handler-level bounds for oversized inputs were not exhaustively traced.

## Search queries

- `grep -n "export function fallbackInputSchema|export function withRequiredArgs|export function validationSchemaFor|additionalProperties|export function exportToolSchemas|export function providerVisibleTools" src/farmbench/tools/registry.ts`
- `grep -n "DRY_RUN_DOMAINS" src/farmbench --include *.ts`
- `grep -n "ALL_TOOL_ARG_KEYS|TOOL_ARG_KEYS_BY_NAME|VALIDATION_ARG_KEYS" src/farmbench --include *.ts`
- `grep -n "ignoredArgs|validateToolArgs\(" src/farmbench/runner/dispatcher.ts`
- `grep -n "providerVisibleTools\(|exportToolSchemas\(" src/farmbench --include *.ts`

## Evidence summary

Counts: Medium 1 (SCH-01), Low 3 (SCH-02, SCH-03, SCH-04), Critical/High 0. All source-verified.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".

## Enhancement pass

- Re-verified: `validationSchemaFor` (`registry.ts:242-261`),
  `VALIDATION_ARG_KEYS` (`:596-611`), `validationInputSchema` assignment
  (`:783-810`); `tool-validation.ts:66-94`, `:106-156`;
  `dispatcher.ts:1273-1283`, `:161-186`; `DRY_RUN_DOMAINS`
  (`registry.ts:218-230`, `input-schema-fallbacks.ts:317-329`) and its importer
  `registry/schema-extras.ts:9-13`; `toolArgSchema`
  (`input-schema-fallbacks.ts:1413-1431`).
- Corrected: SCH-01 citations/scope; SCH-03 "no importer" claim.
- New: NEW-01 (`dry_run` admission vs advertisement).
- Could not re-verify: runtime behaviour of any tool call (no dispatcher probe),
  the full registry enumeration, and handler-level bounds for oversized inputs.
- Queries: reads of `tools/registry.ts`, `tools/input-schema-fallbacks.ts`,
  `tools/registry/schema-extras.ts`, `runner/tool-validation.ts`,
  `runner/dispatcher.ts`; greps for `DRY_RUN_DOMAINS`, `validationInputSchema`,
  `CALLER_ATTESTATION_ARG_KEYS`, `readOnly: true`.
- Evidence classes: source-verified only. Counts: confirmed 2, corrected 2,
  invalidated 0, new 1.
