# Dispatch and envelopes

The `invokeToolCore` guard chain, the envelope contract and result-code normalization. Result: **functional**; three low findings (`FZ-05`, `FZ-09`, `FZ-10`).

Docs: [[tools#Agent tools#Dispatcher sessions]], [[tool-domains#Tool domains#Result codes]], [[error-model#Error model#Tool result codes]], [[error-model#Error model#Error taxonomy]], [[public-api#Public API]].

## Guard order

`src/farmbench/runner/dispatcher.ts#invokeToolCore` (1008-1629) applies, in order: round budget (1015-1030), JSON-serializable args (1032-1047), 64 KiB payload (1048-1061), unknown-tool three-strike lock (1070-1098), phase availability (1100-1114), external-labour policy (1116-1129), `dry_run` support (1130-1147), nested `undefined` (1148-1162), non-interactive Night (1164-1184), prerequisite domain (1186-1205), bankruptcy (1207-1217), session tool list (1219-1248), identical-failure lock (1250-1266), object shape (1268-1282), `validateToolArgs` (1283-1303), then handler dispatch (1457-1494). A post-handler invariant failure discards the candidate state (1538-1554). This order matches the documented contract in [[tools#Agent tools#Dispatcher sessions]] exactly.

Each early rejection is a `ToolEnvelope` with a canonical code and, where useful, `enablingTool` (e.g. `advance_one_day` for phase, `hire_worker` for crew, `install_tile` for trafficability elsewhere). No early guard throws.

## Envelopes

- `ToolEnvelope<TData>` (`dispatcher.ts:367-372`) is a base of metadata intersected with `{ok:true,data:TData}` or `{ok:false,data:TData & ToolFailureData}`; `isSuccessfulEnvelope`/`isFailedEnvelope` (374-386) narrow on the literal `ok`. The narrowing is sound; `ToolFailureData` fields are all optional, so it is a shape guarantee, not a complete-error guarantee.
- `envelope` (687-733) computes the state hash/NAV from the cached snapshot, canonicalizes the code (694), derives status (695), and keeps the emitter's raw code as `data.rawCode` when it changed (699-702). `ok` is the status-derived boolean, so `QUEUED`/`PARTIAL_FILL` are successful envelopes.
- `toolStatusForCode` (`registry-types.ts:435-453`) maps accepted codes to `ok/queued/partial`, harness faults to `error`, and known boundary/domain/canonical codes to `rejected`.
- `classifyToolError` (`tool-codes.ts:944-958`): `HarnessError` → `HARNESS_ERROR` harness, `FarmBenchValidationError` (incl. `ToolInputError`) → `VALIDATION_ERROR` not harness, `FarmBenchError` → its code not harness, anything else → `HARNESS_ERROR` harness. The unexpected-`TypeError`/`RangeError` branch is what makes raw engine bounds-throws look like harness faults (see the recovery doc in the invariant probe; handlers should throw `ToolInputError` instead).

## `FZ-05` (Medium) `get_memory` rejects its own `action` argument

- File/symbol: `src/farmbench/tools/registry/memory.ts#parseMemoryReadQuery` (144-274), `get_memory` invoke (364-410).
- Why: when `action !== 'recall'`, the full args record is passed to `parseMemoryReadQuery`, whose `allowedFields` are `section`, `entry_id`, `archive`, `cursor`, `limit` (163-169). Any supplied `action` (e.g. `"get"` or `"read"`, which the tool's own `action: 'get'` surface invites) is reported as `field is not supported` and returned as `MEMORY_SCHEMA_VIOLATION` (389-395).
- Exact fix: accept and ignore a known `action` value in `parseMemoryReadQuery` (or strip it before the call), keeping unknown fields rejected.
- Regression: positive - `get_memory {action: 'get'}` returns the default page; negative - `get_memory {bogus: 1}` still returns `MEMORY_SCHEMA_VIOLATION` naming `bogus`.

## `FZ-09` (Low) Duplicate literal in `TOOL_RESULT_CODES`

- File/symbol: `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (146-661).
- Why: `'HERBICIDE_CARRYOVER_HIGH'` appears twice (in the main block and again in the cross-wave block). The Set membership is unaffected, so runtime behavior is correct, but the inventory is advertised as generated and the duplicate shows the generator does not dedupe; a future removal of one copy could look like the code disappeared.
- Exact fix: dedupe the tuple (`[...new Set(...)]`) in the generator and assert sorted uniqueness in the boundary inventory test.
- Regression: positive - `new Set(TOOL_RESULT_CODES).size === TOOL_RESULT_CODES.length`; negative - `isKnownToolCode('HERBICIDE_CARRYOVER_HIGH')` stays true.

## `FZ-10` (Low) Doc says the dispatcher leaves legacy codes unnormalized; it normalizes them

- File/symbol: `lat.md/tool-domains.md:39` vs `dispatcher.ts#envelope` (687-707).
- Why: the doc says `canonicalToolCode` is "opt-in only: the dispatcher leaves legacy codes on the wire". The envelope calls `canonicalToolCode(code)` on every result and emits the canonical code as `code` with the raw one in `rawCode`. `tool-codes.ts`' own header ("normalized once at the dispatcher envelope seam") is correct.
- Exact fix: correct the `tool-domains.md` sentence.
- Regression: documentation-only; a dispatcher test should assert `UNKNOWN_TOOL` surfaces as `NOT_FOUND` with `rawCode: 'UNKNOWN_TOOL'`.
