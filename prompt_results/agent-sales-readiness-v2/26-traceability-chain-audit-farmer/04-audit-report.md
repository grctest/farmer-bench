# Stage 4 — Audit report

Question: check `chainAuditReport`; is it more than a notice and does a sale tool read it?

## What works

- **source-verified** `chainAuditReport` is a pure projection over persisted records and the
  `LIFECYCLE_CHAINS` table; it produces per-duty rows plus summary counts and `traceable`
  (`src/farmbench/engine/chain-audit.ts:41-94`).
- **source-verified** It has real readers beyond a notice:
  - `neighbourSaleBlock` uses `traceable` to refuse honey and finished goods at neighbour trades and
    food-bank donations with `TRACEABILITY_INCOMPLETE` and `enablingTool: 'record_chain_audit'`
    (`src/farmbench/engine/community.ts:382-399`);
  - `verificationFieldsFor` folds the summary into `chainDutiesComplete/Total` and `auditReady`
    (`src/farmbench/engine/verification.ts:855`), which feeds an observation alert
    (`observe-alerts.ts:3023`);
  - `deriveConductProfile` publishes chain-audit coverage for ranking/telemetry
    (`src/farmbench/runner/conduct.ts:352`);
  - `get_chain_audit` / `get_lifecycle_guide` read tools.

## What is broken

- **source-verified** No ordinary spot, elevator, direct, specialty or forward-contract sale reads the report. The only settlement gate is the neighbour/donation outlet. So an agent's custody work does not change buyer acceptance or price at commodity outlets.
- **source-verified** `traceable` treats `waived` duties as not traceable (`chainAuditTraceable`
  requires `complete === total`, `chain-audit.ts:94-100`), so a legitimate waiver still blocks the
  honey/neighbour gate with no way to see why.

Fix: consume `chainAuditReport().traceable` in elevator/contract acceptance (or expose a documented
risk discount), and treat `waived` as satisfied for the outlet gate.
