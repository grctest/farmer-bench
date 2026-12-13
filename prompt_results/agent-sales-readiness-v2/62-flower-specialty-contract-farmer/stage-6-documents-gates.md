# Stage 6 - Documents and gates

Does a missing filed document or failed cleanout/identity gate block the contract sale
through the dispatcher, naming the enabling tool?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sign florist, settle with
  zero documents, then file three of four documents, then file all four, and diff the
  responses and the ledger.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `markets-specialty.ts#file_specialty_document` (:560-619).
- `settle_specialty_contract` document gate (:1011-1046); identity gate
  (:1149-1236); canola diversion exception (:1166-1221).
- `specialty-contracts.ts#cleanoutEvidenceStatus` (:267-279), `#cleanoutComplete`
  (:282-287), `#specialtyIdentityGates` (:1194-1267).
- `postSpecialtySettlement` document/programme echo (:1874-1881).

## Verdict: advisory-only

Works:

- `file_specialty_document` only accepts a document on that programme's published list
  and is idempotent (:582-601).
- When a `contractId` is supplied, settlement lists every missing document and returns
  `MISSING_DOCUMENT` with `enablingTool: 'file_specialty_document'` (:1022-1038).
- An identity-gated lot returns `IDENTITY_GATES_FAILED` with `failed`, the gate table and
  `enablingTool: 'sample_lot'` (:1222-1236).

Broken:

- The document gate is only evaluated when the caller passes a contract. Settling the
  same lot without `contractId` skips all four florist documents (:1004-1046 vs
  :1079-1161). This is the bypass behind F62-01.
- The documents are strings, not evidence. `delivery_slot` does not check that a slot was
  booked, and `cool_holding_log` does not check the flower cooler setpoints; the
  settlement only reports `coolerSetpoints` from the lot (`saleConditionProvenance`
  :1717-1746). `grade_certificate` does not carry a grade either - the lot grade gate
  (:1126-1147) is a separate, real check.
- `cleanoutEvidence` is a string (`met`/`short`/`no_evidence`) inside the boolean gate
  table, and `allMet` is `Object.values(gates).every(Boolean)` (specialty-contracts.ts:
  :1257-1266). All three strings are truthy, so the evidence field never affects
  `allMet`, and `specialtyIdentityFailures` (:1269-1275) can never report it. The
  separate `cleanout` boolean still fails closed when a `cleanout_log` document exists,
  so this is a table-integrity defect, not an open gate for IP programmes.

Fix:

- Require a signed contract (and its documents) for any programme premium, independent
  of how the programme id was resolved.
- Bind `delivery_slot` to the persisted booking and `cool_holding_log` to the persisted
  cooler temperature/RH at filing time, storing the evidence on the contract.
- Make `cleanoutEvidence` a boolean gate or exclude it from the `allMet` reduction.

Findings: F62-01, F62-07, F62-09.
