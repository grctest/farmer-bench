# 74 Stage 6 — Sale interplay (all-outlet parity)

Verdict: **Partially functional** (source-verified). Certificate, standstill, quarantine, withdrawal and deadstock legs are the same gate at every outlet; exceptions are the broiler-maturity split and outlet-specific lot/residue extras (full table in prompt 73 stage 4, not duplicated here).

| Gate leg | Shared implementation | Outlets verified | Recovery tool named | File:symbol |
|---|---|---|---|---|
| Certificate | `certificateForHerd(herd,ordinal)` — newest cert ≤ ordinal, native cert if no purchase | cull, sell, auction, processor_delivery, send_to_processing, process, sell_product | `manage_livestock action:movement` | `livestock-movements.ts:423-462`; `livestock-sale-gate.ts:627-637` |
| Arrival standstill | `arrivalStandstill(movements,ordinal,purchaseOnFile)` | all (gate-internal) | `standstill_status` (name only; clock is elapsed days) | `livestock-sale-gate.ts:456-470` |
| Quarantine / zones / material vector | `herdQuarantined`, `quarantineUntilDay`, episode+fresh marker, radius/control-zone | all | `standstill_status` / `treat` (clinical) | `livestock-sale-gate.ts:471-586` |
| Withdrawal | `saleGateForHerd` → group `checkLivestockSaleAllowed` + per-animal stamps | all; scoped outlets (cull/process/sell) may sell clean subsets, unscoped block whole herd | `inspect`/`treat` via enabling map | `livestock-cohorts.ts:1682-1907`; `livestock-sale-gate.ts:588-606` |
| Deadstock | dead individuals in scope | all | `depopulate` | `livestock-sale-gate.ts:608-625` |

Caller-forged proof: `certificateId/certificateOnFile/*Cleared` flags are ignored at movement issuance and never read by the gate (gate reads only persisted rows) — verified in `livestock-movements.ts:82-103,451-461`. Movement/certificate id uniqueness is invariant-checked (`invariants-livestock.ts:128-166`), but note MV-05: only the earliest purchase row is preserved across cap rolls, so a transfer certificate older than the retained window disappears and `CERTIFICATE_REQUIRED` recurs until re-issued (recovery: one `action=movement` call, unless withdrawal/standstill blocks issuance — in which case the sale is blocked anyway).
