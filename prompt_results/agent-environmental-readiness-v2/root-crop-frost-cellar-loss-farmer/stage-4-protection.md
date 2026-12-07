# Stage 4 - Protection

Does a clamp or heated store change the persisted condition and measurably avoid the loss?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Paid clamp protection | `protectClampLot` raises storability +0.1 (cap 0.95), sets `clampCondition: 'protected'` | `src/farmbench/engine/crop-quality.ts:2504-2524` | source-verified |
| Costed ledger posting | 1,200 cents, idempotent, insufficient-funds gate | `src/farmbench/tools/registry/storage.ts:150-207` | source-verified |
| Action reachable | `protect_clamp` action dispatches to `protectClampPaid` | `src/farmbench/tools/registry/storage.ts:1856-1857` | source-verified |
| Alternative set path | `store_root_crop` accepts `clampCondition` or `frostProtection:true` | `src/farmbench/tools/registry/storage.ts:2209,2252-2266` | source-verified |
| Avoids frost loss | protected lots skipped in Night exposure | `src/farmbench/engine/crop-quality.ts:498-500` | source-verified |
| Alert names correct tool | **No** - `ROOT_FROST_EXPOSURE -> configure_root_store` | `src/farmbench/engine/observe-alerts.ts:3290,3468-3469` | source-verified |
| `configure_root_store` can protect | **No** - only temp/RH/ventilation | `src/farmbench/tools/registry/storage.ts:2601-2741` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_storage action=protect_clamp`, `store_root_crop`, `configure_root_store`.
- **Registration / availability:** storage domain; protection actions are paid and available.
- **Handler:** `protectClampPaid` / the store-root-crop handler.
- **Engine mutation:** `clampCondition: 'protected'`, raised `storability`; `configure_root_store` writes only `holdingTempC`, `holdingRhPct`, `ventilationOn`.
- **Scheduler / Night caller:** the protected flag is read by the Night exposure pass.
- **Persisted state / invariants:** `clampCondition` bounded enum; storability <= 0.95.
- **Observation / alert:** `frostProtected` in observation; but the frost notice's `enablingTool` points at the wrong tool.
- **Ledger / NAV:** 1,200-cent storage debit / cash credit on protect.

## Notes

Protection is real and measurably avoids the loss. The defect is navigational: an agent following the `ROOT_FROST_EXPOSURE` notice calls `configure_root_store`, which cannot set protection, and may waste turns before discovering `protect_clamp`. See RFC-01.
