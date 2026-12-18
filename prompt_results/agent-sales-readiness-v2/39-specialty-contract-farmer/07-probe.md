# Stage 7 — Probe

Question: sell with missing documents and forged marks under `--seed 1`; confirm rejection
names the enabling tool.

Probe surface: `bun run farmbench play --seed 1 --commands '<json array>'` (the same
`createSession`/`invokeTool` dispatcher a model run uses; no test suite, no provider). Four
short probes were run; all calls below are verbatim observed envelopes (trimmed to the
relevant fields).

## Probe P1 — missing documents, then filed documents, then gates

Commands: `get_specialty_terms(ip_corn)` → `sign_specialty_contract(ip_corn)` →
`settle_specialty_contract(lotId L-002, contractId, quantity 100, priceCentsPerUnit 99999,
passedSpec true)` → file the four documents → `sample_lot(L-002, ip_corn)`.

Observed:

- `get_specialty_terms` → `OK`, documents
  `["approved_seed_sku","isolation_record","cleanout_log","off_type_sample"]`, premium 50.
- `sign_specialty_contract` → `OK`, `contractId: "SPEC-0-1-ip_corn-1"`.
- First settle → `MISSING_DOCUMENT`,
  `{"contractId":"SPEC-0-1-ip_corn-1","missing":["approved_seed_sku","isolation_record","cleanout_log","off_type_sample"],"enablingTool":"file_specialty_document"}`.
- Each `file_specialty_document` → `OK`, `filed: true`, shrinking `remaining[]`.
- `sample_lot` → `OK` with
  `gates {"approvedSku":false,"isolation":false,"cleanout":false,"cleanoutEvidence":"no_evidence","offType":false,"refuge":true,"audit":true,"allMet":false}`
  and `failed ["approvedSku","isolation","cleanout","offType"]`.

## Probe P2 — forged identity marks at settlement

Command: `settle_specialty_contract(lotId L-002, contractId, quantity 100,
priceCentsPerUnit 99999, passedSpec true, cleanoutHoursLogged 99, isolationDistanceM 100,
offTypePct 0.01)`.

Observed: `VALIDATION_ERROR`,
`{"tool":"settle_specialty_contract","issues":[{"path":"","message":"must NOT have additional properties"}],"ignoredArgs":["priceCentsPerUnit"]}`.
The forged identity marks are refused by the closed schema; the forged price is echoed as
ignored.

## Probe P3 — no contract named

Commands: `sample_lot(L-002, ip_corn)` → `settle_specialty_contract(lotId L-002, quantity 100)`
(no `contractId`, no documents ever filed).

Observed: settle → `IDENTITY_GATES_FAILED`,
`{"lotId":"L-002","programmeId":"ip_corn","failed":["approvedSku","isolation","cleanout","offType"],"identityGates":{...},"identityRecord":{"programmeId":"ip_corn","isolationRequiredM":50,"cleanoutHoursLogged":0,"cleanoutHoursRequired":0,"cleanoutEvidence":"no_evidence","stewardshipAuditPassed":true,...},"enablingTool":"sample_lot","settlementCents":0}`.

The document check did not run at all: with no `contractId` the handler reaches the identity
gate with zero documents filed (`markets-specialty.ts:1004-1039` is the only document check;
`:1142-1227` is the gate).

## Probe P4 — slot reservation

Command: `settle_specialty_contract(lotId L-002, quantity 10, reserveSlot true,
buyer "florist", deliverySlot "morning")`.

Observed: `{"ok":false,"code":"SLOT_RESERVED","data":{"buyer":"florist","slot":"morning","reservations":1,"dueDay":1,"scheduledId":"SPEC-DELIV-florist-morning-0-1-1"}}`.
A successful reservation is reported as a failed envelope.

## What works

- Missing documents are refused with the exact missing list and the enabling tool
  (`MISSING_DOCUMENT` → `file_specialty_document`).
- Caller identity marks cannot reach the handler; caller price marks are echoed as ignored.
- A non-conforming lot is blocked with `settlementCents: 0` and the failed gate list.
- Identity is recomputed from state (the `identityRecord` contains derived values, not the
  forged ones).

## What is broken

- **source-verified (Medium)** Documents are enforced only on the contract route; P3 shows a
  no-contract settlement sailing past the document check. A lot with passing identity but no
  filed paperwork would be paid the programme premium.
- **source-verified (High)** A fully planted lot loses its seed-lot identity evidence (stage
  3), so a conforming lot can still fail this gate.
- **source-verified (Low)** `IDENTITY_GATES_FAILED` always names `sample_lot`
  (`markets-specialty.ts:1214-1226`), even when the failed gate is isolation
  (`record_isolation`), cleanout (`manage_sprayer clean` + bin prep) or SKU (`order_input`).
- **source-verified (Low)** `SLOT_RESERVED` reads as a rejection (P4).

## Fix

- Enforce the programme document list on every premium-paying settlement, not only when
  `contractId` is supplied (`markets-specialty.ts:1004-1039`).
- Map each failed gate to its own enabling tool in the `IDENTITY_GATES_FAILED` payload
  (`:1214-1226`).
- Reclassify `SLOT_RESERVED` as informational (`registry-types.ts:420-431`).

Evidence: **runtime-probed** (`--seed 1`), with source references.
