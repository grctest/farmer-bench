# Stage 6 - Documents and gates

**Prompt question (section 3.6).** Does a missing filed document or failed `cleanoutComplete` / identity gate block the contract sale through the dispatcher, naming the enabling tool?

**Verdict: works for the missing-document rejection; the documents themselves are caller attestations, and the whole document gate is bypassable.** An identity failure does block and names `sample_lot`, but the four florist documents are arbitrary strings with no state evidence behind them, and a settlement with no `contractId` never checks them.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts C_missing_document
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts D_identity_fail
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts I_grade_and_unit
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts B_no_contract
```

**Observed ledger deltas:** `C_missing_document` **0c** (lot stays at 100), `D_identity_fail` **0c**, `I_grade_and_unit` **0c**, `B_no_contract` **+66,800c** with zero contracts and zero documents filed.

```
C_missing_document {"settle":"MISSING_DOCUMENT","missing":["cool_holding_log"],"enablingTool":"file_specialty_document","cashDeltaCents":0,"lotQuantity":100}
D_identity_fail {"settle":"IDENTITY_GATES_FAILED","failed":["approvedSku"],"enablingTool":"sample_lot","cashDeltaCents":0,"lotQuantity":100}
I_grade_and_unit {"cullCode":"UNACCEPTED_GRADE","cullAccepted":["florist_a","florist_b","florist_c"],"cullEnablingTool":"sample_lot","unitCode":"UNIT_MISMATCH","unitEnablingTool":null}
B_no_contract {"sample":"OK","identityGates":{"approvedSku":true,"isolation":true,"cleanout":true,"cleanoutEvidence":"no_evidence","offType":true,"refuge":true,"audit":true,"allMet":true},"settle":"OK","payableCents":66800,"ipPremiumCentsPerBu":18,"contractsSigned":0,"documentsFiled":0,"cashDeltaCents":66800}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `file_specialty_document` | `markets-specialty.ts:553-617` | Registered via `specialtyMarketToolEntries` (`:364`); validates `contractId` exists, `document` is in `specialtyProgrammeTerms(contract.programmeId).documents`, and stores the string in `contract.documents`. It reads no lot/field/ledger state. |
| Contract document check | `markets-specialty.ts:1004-1039` | Inside `settle_specialty_contract`, **only** when `contractId.length > 0`. Returns `MISSING_DOCUMENT` with `enablingTool: file_specialty_document`. |
| `usesPersistedGates` and identity gate | `markets-specialty.ts:1142-1227` | `contract !== undefined || lot.specialtyIdentity !== undefined || fieldIdentity !== undefined`; failure returns `IDENTITY_GATES_FAILED` with `enablingTool: sample_lot`. |
| Florist grade gate | `markets-specialty.ts:1119-1141` | `FLOWER_GRADES` minus `cull`; failure returns `UNACCEPTED_GRADE` with `enablingTool: sample_lot`. |
| Programme / unit gate | `markets-specialty.ts:1079-1118` | `SPECIALTY_PROGRAMME_REQUIRED` names `sign_specialty_contract`; `UNIT_MISMATCH` names no enabling tool. |
| `cleanoutComplete` / `cleanoutEvidenceStatus` | `specialty-contracts.ts:265-285` | Used inside `specialtyIdentityGates` (`:1228-1237`). For the florist row there is no `cleanout_log` document, so the cleanout gate is waived. |
| Cooler gate (not called here) | `src/farmbench/engine/infrastructure-assets.ts:435` (`flowerCoolingGate`), `:506` (`flowerCoolerCapacityGate`), `:554` (`flowerLotHoldingFailed`) | Live callers: `market-channels.ts:800` (`sell_direct`), `storage.ts:1792` (`manage_storage action=hold_flowers`), `crop-completion.ts:1459`, `observe-alerts.ts:2669`. **None in `markets-specialty.ts`.** |
| Comparable evidence-bound document closure | `src/farmbench/engine/programs.ts:788` (`programDocumentClosure`), `:861` (`programDocumentClosureStatus`) | The FSA path requires a persisted current-year acreage report, so a caller document name alone cannot close it. |

## What works

- A missing required document blocks the settlement with `MISSING_DOCUMENT`, names `file_specialty_document`, lists the missing documents, and leaves cash and inventory untouched (`C_missing_document`).
- A failed identity gate blocks with `IDENTITY_GATES_FAILED`, names `sample_lot`, and leaves cash and inventory untouched (`D_identity_fail`).
- A cull-grade flower lot is refused (`UNACCEPTED_GRADE`, accepted grades echoed) and a bushel-unit flower lot is refused (`UNIT_MISMATCH`, expected/actual unit echoed).
- `file_specialty_document` rejects a document that is not in the programme's published list and is idempotent on a repeat filing.
- No silent grade default on the florist path: although `gradeInput` falls back to `grade_1` at `:1255-1258`, the florist grade gate at `:1119-1141` runs first and refuses a lot with no grade, so the grain default is unreachable for a florist contract.

## What is broken or missing

- **Documents are caller strings, not evidence.** `file_specialty_document` accepts `grade_certificate`, `variety_record`, `delivery_slot` and `cool_holding_log` for a florist contract with no check that a grade was assigned, a variety persisted, a slot booked or the bunches cooled. Contrast the FSA closure path, which requires a persisted acreage report. See FB-04.
- **The document gate is bypassable.** When no `contractId` is supplied, `settle_specialty_contract` resolves the programme from persisted lot/field identity (or a caller `contractKind`), sets `usesPersistedGates` true, and pays the 18c/bunch premium without any contract or document check (`B_no_contract`). See FB-01.
- **`cool_holding_log` does not gate the cooler.** The specialty outlet never calls `flowerCoolingGate`/`flowerLotHoldingFailed`, while `sell_direct` refuses an uncooled flower lot (`market-channels.ts:800`). A bunch lot that was never held in a cooler can settle through the programme. See FB-05.
- **Wrong enabling tools.** `UNACCEPTED_GRADE` points at `sample_lot`, which samples identity and cannot change a grade; `UNIT_MISMATCH` points at nothing. See FB-15.
- **`cleanoutComplete` is not exercised for florist.** The florist terms omit `cleanout_log`, so cleanout is waived; the `cleanoutEvidence` string still rides the gates record as `no_evidence` while `allMet` is true (FB-11).
- **A settled contract still accepts document filings.** `file_specialty_document` does not check `contract.status` or `settledLotIds`, so paperwork can be back-filled after delivery.

## How to fix

1. Derive documents instead of accepting them: `grade_certificate` from the persisted lot grade and grader record, `variety_record` from the planting variety, `delivery_slot` from `contract.deliverySlot`, `cool_holding_log` from `flowerCoolingGate` + `hold_flowers` setpoints. Reject a filing that the state cannot corroborate (same pattern as `programs.ts#programDocumentClosure`).
2. Require a signed contract for any programme-priced settlement (or require the documents and slot when the programme is resolved from lot identity) - see FB-01.
3. Call `flowerCoolingGate(state)` and `flowerLotHoldingFailed(state, lot)` in `settle_specialty_contract` and return their code with `enablingTool: 'manage_storage action=hold_flowers'` when it fails.
4. Fix the enabling-tool references: grade refusal -> the harvest/grading path or `hold_flowers`; unit mismatch -> `sell_direct`/`hold_flowers` with the florist channel.
