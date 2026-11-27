# Step 3 — Preserve discriminated results

**Source-verified** in `src/farmbench/runner/dispatcher.ts`:

- `ToolEnvelopeBase` (lines 310-331): `status`, `code: ToolResultCode`, `stateHash`, `navCents`, `roundsUsed`, `roundsLeft`, `phaseClosing`, optional `advisory` and `phaseClosed`.
- `ToolFailureData` (lines 334-343): optional `reason`, `message`, `tool`, `issues[]` (`path`, `message`), `harness`.
- `ToolEnvelope<TData>` (lines 346-350): intersection of the base with `{ ok: true; data: TData } | { ok: false; data: TData & ToolFailureData }`.
- `isSuccessfulEnvelope` / `isFailedEnvelope` (lines 353-364): `ok === true` / `ok === false` type guards.
- `envelope()` (lines 618-652) builds arms via `requireToolResultCode(code)` and casts failure data only at the construction boundary; `rejectedToolEnvelope()` (lines 663-670) builds boundary rejections.
- Codes are validated by `tools/tool-codes.ts#requireToolResultCode`, `#isKnownToolCode`, with `CANONICAL_TOOL_ERROR_CODES`, `BOUNDARY_RESULT_CODES`, `TOOL_RESULT_CODES`, `LEGACY_TOOL_CODE_ALIASES`.

**Verdict**: The published envelope is a genuine discriminated union with `ok` narrowing and typed failure data; no cast is required at consumer sites. Published through `public/ops-runner.ts` (source-verified alias) and reachable from root via `public/runner.ts`.

**No fix proposed.** Do not flatten the union or move failure fields into the base. `lat.md/public-api.md#Tool envelopes` accurately describes the contract.
