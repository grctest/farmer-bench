# Consequence audit 04 - contagion, biosecurity and quarantine

## Scope
How infection pressure and vector/material transfer become a herd- or flock-wide event, and how movement control, isolation, treatment, withdrawal, veterinary and food-safety gates, culling and disposal bound it. Caller attestations must not replace persisted disease truth.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for next-season carryover). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
The biosecurity core is strong: one livestock sale gate enforces clinical sickness, arrival standstill, herd quarantine, `quarantineUntilDay`, material-vector episodes, standstill radius, HPAI control zone, withdrawal, dead stock, certificates and broiler maturity in a deliberate order (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`); evasion fines post once through a ledger once-key (`#postEvasionFine`); processor capacity is a ledger-keyed slot ledger (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`); and the shared consumption gate blocks held/unsound lots at donation and neighbour sale (`src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`). Two gaps weaken it: a caller boolean can clear a persisted honey residue hold (High), and a confirmed episode does not follow a replaced herd (Medium).

## Technical-support result
Sound in the sampled paths; no crash, double-post or unbounded integer found.

## Economic result
Partially sound: residue-hold clearance is free by attestation, and the replacement-herd hop can skip quarantine settlement.

## Coverage caveats
Sampled; pen-level SEIR and 730-day inheritance were reasoned from source, not run.
