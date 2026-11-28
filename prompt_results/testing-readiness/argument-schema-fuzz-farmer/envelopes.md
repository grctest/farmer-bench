# Envelopes

Checks `ToolFailureData`/`isFailedEnvelope`/`isSuccessfulEnvelope` narrow correctly and typed data survives success.

## Documented intent
- `lat.md/public-api.md` (tool envelopes): consistent success/failure shapes.

## Current source
- `ToolEnvelope<TData>` failure arm types data as `TData & ToolFailureData`; narrowing guards `isSuccessfulEnvelope`/`isFailedEnvelope` are exported. `[source-verified]` (`runner/dispatcher.ts:312–365,655`).
- `[runtime-probed]` all probed calls returned envelopes with `ok`, `code`, `status`, `stateHash`, `navCents` and structured `data`; successful calls preserved typed fields.

## Finding
- **FS-5 (still open, Low):** the failure arm intersects `TData` rather than `Partial<TData>`, over-promising data on failure. `[source-verified]`.

## Verdict
Runtime narrowing: **pass**. Type-level precision: **minor gap**.
