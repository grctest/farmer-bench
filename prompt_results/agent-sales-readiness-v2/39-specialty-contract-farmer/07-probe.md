# Stage 7 - Probe

Sell with missing documents and forged marks under `--seed 1`; confirm rejection
names the enabling tool.

Runtime status: **not re-probed.** The batch rules for this audit forbid running
the app, dispatcher probes or the test suite, so this stage records the expected
behavior traced from source and the exact probe a subsequent run should execute.

## Source-traced expectations

### A. Missing documents

Call `settle_specialty_contract` with a signed contract id and a lot whose
documents are incomplete:

- `markets-specialty.ts:1022-1038` filters `terms.documents` against
  `contract.documents`; a non-empty `missing` returns
  `MISSING_DOCUMENT` with `missing` and
  `enablingTool: file_specialty_document`.
- Expected: `code = MISSING_DOCUMENT`, `enablingTool = file_specialty_document`,
  no inventory or cash change (the return is before `consumeInventoryQuantity`).

Caveat: if the same lot is settled **without** `contractId` but with a persisted
`specialtyIdentity`, the document check is skipped
(`markets-specialty.ts:1157-1161`), so the same lot can settle. That is finding
H1 in `findings-and-fixes.md`, not an expected pass.

### B. Forged caller identity marks

Call `settle_specialty_contract` with `passedSpec: true`,
`ipPremiumCentsPerBu: 999`, `cleanoutHoursLogged: 999`,
`offTypePct: 0`, `isolationDistanceM: 999`, `grade: 'malting'`,
`variety: 'forged'` and `priceCentsPerUnit: 99999`:

- `markets-specialty.ts:1369-1383` and `:1261`, `:1328-1330` echo each as
  `ignoredArgs`; `markets-specialty.ts:1275-1308` prices from
  `settledLotPriceCents` and `markets-specialty.ts:1384-1389` from the derived
  identity. Expected: `code = OK` (if the lot is otherwise conforming) with
  `ignoredArgs` containing the forged keys, and the paid price equal to the
  engine price - not 99,999.

### C. Forged programme label

Call `settle_specialty_contract` with only `contractKind: 'ip_corn'` on a lot
with no contract and no persisted identity:

- `markets-specialty.ts:1059-1078` returns `SPECIALTY_PROGRAMME_REQUIRED` with
  `enablingTool: sign_specialty_contract` and `settlementCents: 0`.

## Probe not executed

No `--seed 1` dispatcher session was run in this audit; the three expectations
above are source-derived. A follow-up probe should assert the three codes and
the absent state mutation (inventory quantity and cash unchanged on A and C).
