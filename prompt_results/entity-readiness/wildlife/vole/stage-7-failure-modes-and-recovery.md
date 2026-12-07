# Stage 7 - Failure modes and recovery

The rejection paths are mostly specific and non-destructive (no ledger write before a
refusal). Out-of-season sightings are not rejected at all; they are recorded as zeros
or silently ignored, and the scout response still claims activation.

## Evidence matrix

| Failure | Behaviour | Source | Evidence | Recoverable |
|---|---|---|---|---|
| Out-of-season sighting | No error; all-zero values. If unseamed, state unchanged but tool says `damageModelActivated: true` | `wildlife.ts:244-246`, `:777-782`; `tools/registry/wildlife.ts:101-102` | source-verified | Misleading, not destructive |
| Stale observation | Status reports `stale:true` + age; alerts skip; damage follows hidden pressure | `wildlife.ts:535-550`, `:575-603` | source-verified | Yes - scout again |
| Four-control cap | `RECORD_CAP_EXCEEDED` before ledger; data `{fieldId, controlId}` | `wildlife.ts:662-664`; `tools/registry/wildlife.ts:156` | source-verified | Yes - wait for expiry (active-only filter) |
| Insufficient cash | `INSUFFICIENT_FUNDS` (normalized to `INSUFFICIENT_CASH`) before ledger | `wildlife.ts:669-671` | source-verified | Yes - earn cash |
| Habituation | No rejection; efficacy decays silently | `wildlife.ts:274-293` | source-verified | Yes - reinstall after expiry; efficacy visible in status |
| Duplicate control | `DUPLICATE_CONTROL` before ledger | `wildlife.ts:656-661` | source-verified | Yes - use another target control or wait |
| Unknown field/product | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | `wildlife.ts:653-655`, `:765-768` | source-verified | Yes |

## Trace

All install refusals return `{ok:false, code}` and the registry returns the original
state (`tools/registry/wildlife.ts:144-156`), so no cash moves on failure. The
dispatcher normalizes legacy codes and records an envelope
(`runner/dispatcher.ts:1475-1488`).

## Gate verdict

Recoverable: **pass**. Specificity: **partial** - the cap rejection gives no expiry or
enabling hint, and out-of-season has no explicit signal (`WLD-VOLE-01`, `WLD-VOLE-09`).
