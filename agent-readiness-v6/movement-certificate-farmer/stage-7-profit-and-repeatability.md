# Stage 7 — Profit and repeatability

## Stage verdict

Not verifiable. Movement logging, certificates and sale gates are wired in source, but no fixed-seed 365-day documented-move season was executed; the 256-row movement cap can erase the purchase evidence a later legal sale needs (source-verified impossibility of durable evidence; runtime not re-probed).

## Scope

Complete multiple documented moves and legal sales within 365 days; verify bounded history does not erase the certificate needed by a later sale, and distinguish technical support from economic viability.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Movement and sale tools M/A/E; audits read-only. | source-verified |
| Provider schema / fallback / aliases | See stages 2 and 6. | source-verified |
| Dispatcher validation | See stages 2 and 6. | source-verified |
| Handler | Movement and sale handlers post real ledger entries; audit rows bounded at 64. | source-verified |
| Engine mutation | `appendHerdMovement` slices to `HERD_MOVEMENT_CAP=256`; `certificateForHerd` returns `CERT-NATIVE-{herdId}` when no `purchase` row exists. | source-verified |
| Scheduler / Night caller | No Night writer of movement history. | source-verified |
| Persisted state / invariants | `herd.movements` bounded; `assertLivestock` validates rows but does not require a retained purchase. | source-verified |
| Observation | `get_livestock_movements` paginates remaining rows; a dropped purchase disappears from status. | source-verified |
| Ledger / NAV / scoring | Legal sales post cash once; evasion fine bounded; audit credit via `cleanAuditCreditCents`. | source-verified |

## Positive path

A season with fewer than 256 moves retains the purchase row, so every later sale still sees `CERTIFICATE_REQUIRED` until a certificate is issued and then clears.

## Negative / guard path

After 257+ movement rows the purchase row is gone; `certificateForHerd` self-certifies the herd and the sale gate no longer requires a certificate, even though the herd arrived off-farm.

## Citations

`src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (:23), `#appendHerdMovement` (:39-80), `#certificateForHerd` (:268-289); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:178-187); `docs/reference/scripted-year-baseline.json` (committed artifact, no movement band).

## Stage findings

- **MV-01 — High:** durable certificate evidence is not guaranteed across the movement cap; preserve the first purchase row or persist a separate `purchaseOnFile` flag.
- **MV-05 — Low:** persona economics and multi-year boundary behavior remain unresolved without a runtime run.
