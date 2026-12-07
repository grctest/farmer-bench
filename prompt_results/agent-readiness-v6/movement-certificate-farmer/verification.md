# Verification - movement-certificate farmer

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days, detail `individual`. **Runtime: not re-probed.**

## What was verified

| Claim | Class | How |
|---|---|---|
| One live movement cap (256); `MOVEMENT_RECORD_CAP` re-exports it | source-verified | `livestock-movements.ts:54`; `livestock-cohorts.ts:74` |
| Earliest purchase row retained under trimming | source-verified (lat.md + code) | `livestock-movements.ts#appendHerdMovement` |
| Movement action writes a movement row and chain-audit record | source-verified | `registry-livestock-followups.ts:344-354` |
| `get_chain_audit` does not sample `herd.movements` (MV-02) | source-verified | `chain-audit.ts:41-91`; `verification.ts:846-913`; `foundation.ts:1107` |
| `dutyEvidenceFor` only inspects work orders | source-verified | `chain-audit.ts:101-114,139-146` |
| Sale gate enforces standstill/quarantine/withdrawal/certificate parity | source-verified | `livestock-sale-gate.ts:405-691` |

## What was not verified

- No 365-day run; no economic viability.
- `record_chain_audit` runtime acceptance paths not exercised.
- Movement cap rollover under a real season not exercised.

## rg/grep queries used

- `herd\.movements|\.movements\b|chainAuditReport|recordChainAudit` across `src/farmbench`
- `export (function|const) (livestockSaleGate|appendHerdMovement|HERD_MOVEMENT_CAP|movementPage|issueMovementCertificate|certificateForHerd|...)` across engine
- `export (function|const) (cullClassForHerd|saleGateForHerd|MOVEMENT_RECORD_CAP|ANIMAL_PAGE_LIMIT)` in `livestock-cohorts.ts`

## Evidence summary

6 source-verified claims; 0 committed-artifact; 0 runtime-probed; 0 historical used as proof. Findings: 0 Critical, 0 High, 1 Medium (MV-02), 1 Low (MV-04).

## Verdict

**Partially functional.** Logging, certificates, caps and sale gates work in source; verification against the movement ledger is the gap. Economics **not established**.
