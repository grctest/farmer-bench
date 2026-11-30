# Stage 2 — Preparation (bin-and-silo steward farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`manage_storage action=prep_bin`: empty-bin threshold, bait boolean, owner-hour/cash gates, prep freshness, prepped/baited multipliers, Night shrink consumption, occupancy-blind engine helper (M-42-3).

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `prep_bin` action at `tools/registry/storage.ts:410`, single entry. | source-verified |
| Reachable | Empty-ish threshold `capacity * 0.02` enforced at `:443-455`; cash/hour gates. | source-verified |
| Executed | Prep handler stamps `lastBinPrepYearIndex/Day` and `binBaited`. | source-verified |
| Effective | `binPrepSpoilageMultiplier:276` consumes freshness/bait in Night shrink; occupancy check only in registry (M-42-3). | source-verified |
| Observable/recoverable | Rejection code names threshold and enabling tool. | source-verified |
| Settled/durable | Prep record persists on structure; `assertBinEntryState:361`. | source-verified |
| Repeatable/economical | Re-prep after freshness expiry allowed; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_storage(action=prep_bin, structureId, bait?, ...)`.
- **Registration/availability:** `storage.ts#storageToolEntries`, dispatch at `:1527`; `TOOL_REGISTRY:579`.
- **Handler:** `registry/storage.ts#prepBin:410`.
- **Engine mutation:** stamps prep year/day and bait on structure; posts cash/hours.
- **Scheduler/Night caller:** multiplier consumed in Night shrink via `market-system.ts`/`drying.ts`.
- **Persisted state/invariants:** structure prep fields; `assertBinEntryState:361`.
- **Observation/alert:** `get_storage_status`; `buildObservation:2702`.
- **Ledger/NAV:** prep cost posts once via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/registry/storage.ts:410,443-455,1527`; `src/farmbench/engine/storage-logistics.ts:263,276`; `src/farmbench/engine/market-system.ts:411`.

## Positive path
Prep an empty bin with bait; assert multiplier reduces Night shrink by the published factor.

## Negative / guard path
Prep a partly filled bin; registry refuses (threshold), but a non-registry writer could stamp a fresh multiplier (M-42-3).

## Findings raised in this stage
M-42-3 (Medium).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-42-3 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
