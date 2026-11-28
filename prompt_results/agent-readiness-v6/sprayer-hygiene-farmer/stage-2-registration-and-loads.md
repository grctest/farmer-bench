# Stage 2 — Registration and loads

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`manage_sprayer action=register|inventory`, pesticide mode mapping, duplicate/cap handling, quantity/shelf-life units, storage-to-inventory link.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | register/inventory actions present once in registry group. | source-verified |
| Reachable | opt-in seam; status/readers work without registration. | source-verified |
| Executed | `registerSprayer`/`inventoryPesticide` mutate the seam synchronously. | source-verified |
| Effective | mode mapped via `PRODUCT_MODE`; efficacy read by `storageEfficacyFactor`. | source-verified — but partial (H-36-2, M-36-1) |
| Observable/recoverable | `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `VALIDATION_ERROR` specific. | source-verified |
| Settled/durable | caps 12 machines / 24 storage records; `assertSprayerHygieneState`. | source-verified |
| Repeatable/economical | duplicate rejected; but free stock can be minted. | source-verified — H-36-2 |

## Complete trace
- **Tool/action and schema:** `manage_sprayer action=register|inventory`; aliases `verb`/`siteId` now admitted by `fallbackArgKeysFor`.
- **Handler:** `tools/registry/sprayer-hygiene.ts` → `registerSprayer:174`, `inventoryPesticide:554`.
- **Engine mutation:** appends `{machineId}` or a `PesticideStorageRecord`; `data.costCents:0`.
- **Scheduler/Night caller:** none for registration/storage.
- **Persisted state/invariants:** `MAX_SPRAYER_MACHINES=12`, `MAX_STORAGE_RECORDS=24`.
- **Observation/alert:** expired stock alert in `sprayerHygieneAlerts:668-677`.
- **Ledger/NAV:** no charge on either action (H-36-2).
- Exact symbols: src/farmbench/engine/sprayer-hygiene.ts#registerSprayer:174 / #inventoryPesticide:554 / #productMode:26 / #storageEfficacyFactor:627.

## Positive path
Register a real machine and inventory fresh stock; efficacy multiplier reads 1.0.

## Negative / guard path
Register a fabricated machine id — assert `UNKNOWN_MACHINE` (currently accepted: M-36-1); inventory 0 L — assert `VALIDATION_ERROR`.

## Findings raised in this stage
H-36-2 (High), M-36-1 (Medium). L-36-5/L-36-7 fixed (fallback aliases now admitted).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
