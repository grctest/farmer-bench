# Stage 12 — Profit, invariants and repeatability (second grain truck)

A source-only audit can establish persistence and guard behaviour but cannot establish a fixed-seed 365-day profit for this entity; no dispatcher run was authorized.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Persistence | source-verified | `engine/tick.ts:80-105` runs the sixteen systems and asserts invariants after every tick; `engine/scoring.ts:549-550,661` includes machine NAV; `engine/ledger.ts#postLedgerEntry` is single-shot. |
| Repeatability seams | source-verified | `engine/machinery.ts:1788-1801` odometer and `lastServiceEngineHours` reset at `machinery-system.ts:1793-1799`; `auctionListing` ids and `equipmentOrderKey` provide year-boundary idempotency. |
| Guard paths | source-verified | mud/frost (`machinery.ts:152-175`), empty tank (`:1221-1241`), breakdown (`:266-276`), cold start (`:1307-1348`) and sale liens are live rejections. |

## Complete trace

- **Settled and durable** — cash, receivables, inventory and NAV post once and survive the next tick.
- **Technical support** — partially functional — persistence and guards are live; the entity-specific gaps above remain.
- **Economic result** — not verifiable from source alone; one seed or a generic reference margin does not prove profitability.

## Stage verdict: **Not verifiable (economic) / Partially functional (technical)**

Applicable findings: dist-fuel, truck-tank, config-obs, payload-weight, odom-drift, auction-fee.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
