# Verification log — argument / schema fuzz farmer

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount EIO). No workspace file was changed.

Runtime-probed (R):
- `exportToolSchemas()` → `{tools:502, schemas:502, closed:502}`; `TOOL_REGISTRY` length 502.
- `get_observation` provider schema: 490 properties, `additionalProperties:false`; dispatch `validationInputSchema.additionalProperties:undefined`; `validateToolArgs(tool,{totally_unknown_key:1})`, `{zones:['x']}`, `{}` → all `{ok:true}`.
- Dispatch `invokeTool`: `get_observation {totally_unknown_key:1}` and `{zones:Array(3000)}` → successful observation envelopes; `manage_consultation {action:123}` → issues at `/action must be string`, missing `verb`, anyOf mismatch; `record_ancillary_income {amountCents:'not-a-number'}` → `/amountCents must be number`.
- `canonicalToolCode`: `UNKNOWN_ID→NOT_FOUND`, `NOT_FOUND→NOT_FOUND`, `INVALID_SALE→INVALID_SALE`.
- Dispatch codes/statuses: `get_soil_report{bad field} → VALIDATION_ERROR/rejected` with reason `field does not exist`; `manage_livestock{bad herd} → UNKNOWN_ID/rejected`; `sell_spot(morning) → PHASE_NOT_ALLOWED/rejected` with enabling tool; `unknown_tool_xyz → UNKNOWN_TOOL/rejected`.
- Envelope guards agreed with `ok` on every probed result; no harness errors or crashes.

Source-verified (S): `lat.md` tool-domains/tools/error-model/public-api/runner-internals/tool-catalog docs; `tools/input-schema-fallbacks.ts{,.json}`, `tools/registry-types.ts`, `tools/registry.ts`, `tools/tool-codes.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `api-manifest.json`, `public/ops-runner.ts`, `core/errors.ts`, `tools/registry/` and `tools/livestock/` enumeration by grep.

Not run: a full 70-KB payload probe, exhaustive per-tool schema-vs-handler parity extraction, a live provider, and `lat check` (CLI unavailable/mount EIO). These are not claimed as runtime evidence.
