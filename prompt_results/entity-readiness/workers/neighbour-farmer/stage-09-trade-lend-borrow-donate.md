# Stage 9 - Specific duties: trade, lend/borrow and donation

Stage verdict: **Partially functional**.

Trade and donation are real state changes with correct settlement. Equipment lend/borrow is a cash-and-record transaction that never moves a working machine between farms.

## Trace

| Duty | Evidence (source-verified) |
|---|---|
| Trade buy | cash debit, inventory lot `NB-<id>-...`, standing +1 (registry/community.ts:925-980). |
| Trade sell | inventory lot consumed, grade-adjusted standing price, cash credit, sale gates (985-1050). |
| Lend/borrow | `share_equipment` (1160-1285): fee from `customWorkRevenueCents`, cash credit (lend) or debit (borrow), loan record, `onLoanTo` set on lend. |
| Borrow | **No machine is added to `state.machinery.machines`** - the borrow branch only pays cash and records a loan (1225-1250). |
| Lend capacity | `onLoanTo` is read only by `return_equipment` and the loan invariant (invariants-community.ts:138-190); `capacityResourcesForState` and the scheduler never exclude a lent machine. |
| Return | `return_equipment` (1286-1370) clears `onLoanTo`, closes the loan, grants +5 standing if on time.
| Donation | `donate` (1380-1500): food bank/town only (`DONATION_COUNTERPARTY_KINDS`, community.ts:94-97), bounded intake, safety gates, NAV-neutral, standing +8.

## Findings

- **NF-02 (Medium)** - lend/borrow moves no machine capacity: borrowing is a pure cash cost, lending leaves the machine fully usable on the farm.
- **NF-05 (Low)** - the Hansen neighbour cannot be a donation recipient.
