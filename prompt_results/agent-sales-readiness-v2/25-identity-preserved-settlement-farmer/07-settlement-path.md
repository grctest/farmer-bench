# Stage 7 — Settlement path

Call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.

## What works

`settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts`, line 828)
is a real, state-mutating handler:

1. Validates lot existence, saleability (`assertLotSaleable`, `lotSettlementGuard`),
   lien state, byproduct block, finished-good gate and flower cooling.
2. Caps `quantity` at the lot's quantity and rejects a zero/negative quantity.
3. Resolves the programme from the signed contract, persisted lot/field identity or caller
   `contractKind`.
4. When a `contractId` is supplied: verifies the contract is signed, all programme documents
   are filed (`MISSING_DOCUMENT`), the lot has not already settled against it
   (`ALREADY_SETTLED`) and the delivery day has arrived (`DELIVERY_WINDOW_NOT_OPEN`).
5. Computes `specialtyIdentityGates` from state and **blocks** the sale with
   `IDENTITY_GATES_FAILED` when any gate fails.
6. On a passing gate, computes
   `ipSettlementCents = identityPreservedSettlementCents(...)`, subtracts any honey oversupply
   and shortfall, applies the certification premium, and posts a real ledger entry
   (`cash` debit / `crop_sales` credit) through `postSpecialtySettlement`.
7. Consumes the sold quantity from inventory and (when a contract was bound) marks the lot in
   `contract.settledLotIds`.

Observed seed-1 evidence:

- Passing gate (ethanol): `settle.code: OK`, `payableCents: 41100`, `cashDelta: 41100`, and
  `finance.cashCents` increased by the same amount; the contract recorded the lot in
  `settledLotIds` (second attempt returned `ALREADY_SETTLED`).
- Failing gate (ip_corn): `settle.code: IDENTITY_GATES_FAILED`, `settlementCents: 0`,
  `cashDelta: 0` — the lot remained in inventory.
- Caller price: `priceCentsPerUnit: 99999` was echoed in `ignoredArgs` and the settled
  `priceCentsPerUnit` was 411 (engine market 386 + 25 premium).
- Undeclared identity overrides (`passedSpec`, `cleanoutHoursLogged`, `offTypePct`,
  `isolationDistanceM`) are rejected by the schema with `VALIDATION_ERROR`
  ("must NOT have additional properties") — the handler cannot be handed a conforming record.
- Missing contract documents returned `MISSING_DOCUMENT` with the exact missing list and
  `enablingTool: 'file_specialty_document'`; an early delivery returned
  `DELIVERY_WINDOW_NOT_OPEN` with `enablingTool: 'end_day'`.

## What is broken or missing

### 1. No premium is receipted as a receivable, and no buyer standing moves (MEDIUM)

Cash is the only holder of the value: `postSpecialtySettlement` posts cash and crop sales
and nothing else. There is no accounts-receivable/contract-payment leg (so an agent cannot
see a specialty contract as a receivable before delivery) and no buyer-standing update on
late, missed or short delivery, despite the published traps. An agent also has no read tool
for the contract after signing — the only feedback is the `specialty_delivery` deadline row.

### 2. The settlement accepts a contract only when the caller passes its id (HIGH, cross-ref Stage 2)

A settlement without `contractId` bypasses the missing-document, already-settled and
delivery-window checks entirely while still paying the premium (`NOCONTRACT` probe:
`OK`, `cashDelta: 41100`, `contracts: null`).

### 3. `contractKind` on the settle call can pick the programme (LOW)

`const contractKind = typeof input['contractKind'] === 'string' ? input['contractKind'] : ...`
(markets-specialty.ts lines 1110-1114) is used to resolve `programmeId` when no contract is
bound. It will not mint a premium on its own (gates still run), but it lets the caller steer
which programme's gate set and premium is applied to a lot.

### 4. The response omits the realised unit price breakdown (LOW)

`payableCents`, `priceCentsPerUnit`, `ipPremiumCentsPerBu` and `settlementCents` are present,
but there is no `committedQuantity`/`remainingCommitment` after a partial settlement, so the
agent cannot tell how much of a signed contract is left.

## How to fix

- Make contract binding mandatory for premium settlement; always enforce delivery window and
  documents.
- Add a contract read tool / observation slice (settled lots, remaining commitment, premium,
  delivery window).
- Add a receivable/prepayment leg for contracted specialty deliveries if the design intends
  contract receivables, and a standing delta for missed/short deliveries.
- Do not read `contractKind` at settlement; resolve the programme from persisted state only.
