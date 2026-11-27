# Error stability

Handler errors are bounded and canonical codes exist, but the dispatcher never canonicalises them.

- **S** `src/farmbench/tools/tool-codes.ts#canonicalToolCode` maps `UNKNOWN_ID`/`UNKNOWN_TOOL` → `NOT_FOUND`, `UNKNOWN_ACTION` → `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS` → `INSUFFICIENT_CASH`, `TOOL_NOT_AVAILABLE` → `PHASE_NOT_ALLOWED`; `#classifyToolError` and `#requireToolResultCode` classify handler throws/codes.
- **S / R** exact grep over `src/` finds `canonicalToolCode` only in `tool-codes.ts` (definition at `:16`, internal use at `:897`); the dispatcher envelope path uses `classifyToolError`/`requireToolResultCode` but not `canonicalToolCode`. **R** direct helper call: `canonicalToolCode('UNKNOWN_ID')='NOT_FOUND'`, `'NOT_FOUND'='NOT_FOUND'`, `'INVALID_SALE'='INVALID_SALE'`. **R** dispatch probes returned raw codes: `get_soil_report{bad field} → VALIDATION_ERROR`, `manage_livestock{herd_id:'HERD-NOPE'} → UNKNOWN_ID`, `unknown_tool_xyz → UNKNOWN_TOOL`, `sell_spot (morning) → PHASE_NOT_ALLOWED`. Finding FS-4 (High): call `canonicalToolCode` in both envelope paths so agents see one stable vocabulary; add contract tests for the mapped codes.
- **S** `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` claim canonicalization happens at the boundary — documentation is ahead of implementation.
- **R** no handler threw an uncaught exception and no harness error appeared in the probed failures.

Verdict: errors are stable but not canonicalised; raw handler codes leak to the provider.
