# Stage 8 — Failure modes and recovery

Enumerates guards and checks they reject without minting cash or lots.

| Guard | Evidence | Class |
|---|---|---|
| Insufficient raw lot | `UNKNOWN_ID`/`INVALID_QUANTITY` (`engine/postharvest.ts:410-416`) | source-verified |
| Eight-line cap | `RECORD_CAP_EXCEEDED` (`:331-333`), distinct from `ALREADY_INSTALLED` (`:328-330`) | source-verified |
| Daily capacity | `CAPACITY_EXCEEDED` (`:439`) with `processedKg` day-key counter | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (`:452-454`, `:334-336`), before ledger | source-verified |
| Caller-supplied grade/price | handler ignores these keys (`crop-animal-expansion.ts:104-111`); sale outlets echo `ignoredArgs` | source-verified |
| Stale/spoiled lot | `EXPIRED_PRODUCT` via `gradedLotSaleGate` (`value-added-processing.ts:338-340`) | source-verified |
| Blocked lien sale | `lienSaleGuard` applied in sale path (`market-channels.ts`) | source-verified |
| Duplicate batch | **no guard** on `processHarvestLot` (suffixed ids instead) — **PH-03** | source-verified |

**Trace:** every rejection returns unchanged `state` before `postLedgerEntry`; retry after restoring cash/capacity or next day succeeds. PH-03 permits a second paid pass over a live lot.
**Verdict:** PARTIAL — PH-03.
