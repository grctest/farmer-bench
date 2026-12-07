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
