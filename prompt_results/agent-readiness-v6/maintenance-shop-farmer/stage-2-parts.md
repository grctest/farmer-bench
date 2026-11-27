# Stage 2 — Parts

## Stage verdict

Partially functional. Part orders validate catalog ids, integer quantities, cost and lead time with arrival gating; no runtime replay of arrival-year boundaries was executed (source-verified; runtime not re-probed).

## Scope

Verify `manage_shop action=order partId=... quantity=...`: catalog part ids, integer quantity, lead days, cost, line caps, arrival-year boundaries, on-hand gating and duplicate order settlement.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_shop action=order` in `src/farmbench/tools/registry/shop.ts#shopToolEntries` (:45). | source-verified |
| Provider schema / fallback / aliases | `partId`, `quantity`, `vendor` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `shopToolEntries` order invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/shop.ts#orderParts`, `#onHandParts`; catalog part authority; lead-day arithmetic. | source-verified |
| Scheduler / Night caller | Arrival materializes through Night part-pass. | source-verified |
| Persisted state / invariants | On-hand/ETA part lines; balanced ledger; `assertStateInvariants`. | source-verified |
| Observation | Shop status shows ETAs/on-hand stock. | source-verified |
| Ledger / NAV / scoring | Part cost via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

An agent orders an integer quantity of a catalog part; cash is charged, the ETA is stamped, and the part arrives on the due day for job binding.

## Negative / guard path

Unknown part id or non-integer quantity is rejected; over-cap orders refuse; no duplicate settlement was confirmed.

## Citations

`src/farmbench/tools/registry/shop.ts#shopToolEntries` (:45); `src/farmbench/engine/shop.ts#orderParts`, `#onHandParts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Stage findings

No stage-specific defect confirmed (source-verified).
