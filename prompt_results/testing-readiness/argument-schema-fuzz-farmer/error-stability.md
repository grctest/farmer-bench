# Error stability

Checks that rejections map to canonical codes and that `ok`/`rejected`/`error` status is consistent.

## Documented intent
- `lat.md/error-model.md`, `lat.md/tool-domains.md#Result codes`: canonical error taxonomy and stable envelope status.

## Current source / runtime
- `canonicalToolCode` maps `UNKNOWN_ID`/`UNKNOWN_TOOL` → `NOT_FOUND`, but is referenced only inside `tool-codes.ts`; dispatcher envelopes use raw handler codes. `[source-verified]` (`tool-codes.ts:897`), `[runtime-probed]` `canonicalToolCode('UNKNOWN_ID') === 'NOT_FOUND'` while `manage_livestock{bad herd}` dispatches `UNKNOWN_ID`.
- `[runtime-probed]` `get_observation{totally_unknown_key}` → `VALIDATION_ERROR`/`rejected`; `manage_livestock{bad herd}` → `UNKNOWN_ID`/`rejected`; no crashes.
- `toolStatusForCode` derives status from the raw code consistently. `[source-verified]`.

## Finding
- **FS-4 (still open, High):** canonicalization helper is not applied at the dispatch seam, so legacy codes reach the agent. `[source-verified]`, `[runtime-probed]`

## Resolved
- Earlier "canonicalToolCode entirely absent": **fixed** — helper exists and works; only dispatcher wiring missing. `[runtime-probed]`

## Verdict
Envelope status: **pass**. Canonical code identity: **gap**.
