# Findings and fixes — argument/schema fuzz (re-audit)

Severity: **High** = provider/dispatch contract mismatch or unreliable error identity; **Medium** = latent regression/discoverability gap; **Low** = hygiene/type caveat. Prose fixes only; no code/schema/fixture changed.

## Open findings

### FS-4 (High) — `canonicalToolCode` is not applied at the dispatch seam
`[[src/farmbench/tools/tool-codes.ts#canonicalToolCode]]` maps `UNKNOWN_ID → NOT_FOUND`, but dispatcher envelopes use raw handler codes. `[source-verified]`, `[runtime-probed]` `manage_livestock{bad herd}` → `UNKNOWN_ID`.
**Fix:** call `canonicalToolCode` in both envelope paths before `toolStatusForCode`/`requireToolResultCode`; add contract tests for the published alias map; keep raw code in `data.rawCode` if needed.

### FS-1′ (Medium) — many declared arg keys have unbounded `{}` schemas
`[[src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema]]` returns `{}` for untyped keys (e.g. `crop`, `zones`), so both provider and dispatch accept wrong types/oversized arrays for them. `[source-verified]`, `[runtime-probed]` 3,000-element `crop` → `OK`.
**Fix:** extend `TYPED_TOOL_ARGS`/set rules so every declared key has a concrete type; add a parity suite asserting wrong types are rejected for all generated tools.
**Resolved sub-claim:** arbitrary unknown keys are now rejected (`get_observation{totally_unknown_key}` → `VALIDATION_ERROR`). `[runtime-probed]`

### FS-2 (Medium) — alias normalization occurs after validation
`[[src/farmbench/runner/dispatcher.ts#invokeToolCore]]` validates raw args (`:1221`) and normalizes at `:1439`. `[source-verified]`
**Fix:** normalize once, validate the normalized value, pass it to the handler, and key idempotency on original args; add a module-load assertion covering both sides of every alias.

### FS-6 (Medium) — unknown-entity rejections lack `NOT_FOUND`/enabling hints
`get_soil_report{bad field}` → `VALIDATION_ERROR` (reason only); `manage_livestock{bad herd}` → `UNKNOWN_ID`; no enabling tool. `[runtime-probed]`
**Fix:** map unknown-entity codes to `NOT_FOUND` (FS-4) and add `enablingTool` using `observe.ts#noticeEnablingTool` as the single map.

### FS-3 (Low) — advertised `binId`/`bin_id` aliases are ignored
Fallback schemas advertise them, but `TOOL_ARG_ALIASES` does not include them and `store_grain` reads only `structureId`; the call now fails validation with an empty-key echo. `[source-verified]`, `[runtime-probed]`
**Fix:** add `binId → structureId` aliases or read both in the handler.

### FS-5 (Low) — failed envelope intersects `TData` instead of `Partial<TData>`
`[[src/farmbench/runner/dispatcher.ts#ToolEnvelope]]` failure arm uses `TData & ToolFailureData`. `[source-verified]`
**Fix:** change to `ToolFailureData & Partial<TData>` with a type-level test.

## Now-fixed since the earlier pass
- **Generated tools accept arbitrary unknown keys at dispatch** (`get_observation{totally_unknown_key:1}` returned `OK`) — **fixed**: now `VALIDATION_ERROR`. `[runtime-probed]`
- **`canonicalToolCode` entirely absent** — **fixed**: helper exists and works; only dispatcher wiring missing (FS-4). `[runtime-probed]`

## What held
502 registered/provider-visible tools with no duplicates; typed hand-written schemas enforcing enums/min/max/`additionalProperties:false`; wrong-type and string-money rejections with structured issues; no crashes, harness faults or half-applied mutations; `ok`-consistent narrowing guards; phase/availability gating with `enablingTool`; 3-strike locks and 64 KiB bound intact.
