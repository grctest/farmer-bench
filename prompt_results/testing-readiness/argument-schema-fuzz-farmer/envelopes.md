# Envelopes

Failure envelopes consistently narrow on `ok`; the failed branch's type intersection is a static caveat.

- **S** `src/farmbench/runner/dispatcher.ts#ToolEnvelope` declares the failed branch as `{ok:false, data: TData & ToolFailureData}` (`:264–268`); `#isFailedEnvelope` (`:360`) and `#isSuccessfulEnvelope` (`:353`) narrow on the `ok` flag; `ToolFailureData` carries `reason`, `issues`, `enablingTool` or domain payloads.
- **S** `src/farmbench/public/ops-runner.ts` re-exports both guards; `lat.md/public-api.md#Tool envelopes` documents the shape.
- **R** every probed failure (`VALIDATION_ERROR`, `UNKNOWN_ID`, `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`) had `ok:false`, `status:'rejected'` and at least one failure field in `data`; both narrowing guards agreed with `ok` on every result. No envelope claimed success while carrying an error.
- **S / Low** FS-5: because `TData` is intersected (not partial) on the failed branch, a caller typed to a concrete tool result sees success-only fields as present on failures. **Fix:** change to `ToolFailureData & Partial<TData>` if source compatibility allows, or document the intersection in `lat.md/public-api.md#Tool envelopes`.

Verdict: runtime envelope contract holds; only the static type remains imprecise.
