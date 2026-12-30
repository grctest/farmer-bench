# 1. Mint observed

## Purpose

The first handler must really create an inventory lot, cash or receivable before the injected failure, so the rollback test is not vacuous. This is verified in `probes/probe-cross-enterprise-rollback.seed1.ts` cases `A`, `B` and `G` (fixed seed `1`).

## Doc baseline

- `lat.md/tools.md#Dispatcher sessions`: a handler returns a replacement `FarmState` that the dispatcher commits after validation; "`invokeBatch` runs every call in a round independently in order, giving each call atomicity without a batch-level rollback."
- `lat.md/state-seams.md#State seams`: state seams are owned by domain modules and extended state is additive.
- `lat.md/finance.md#Ledger`: every money movement is a balanced posting, and `assertLedgerBalanced` guards state checks.

## Observed mints

### Case A — input order (input/marketing enterprise)

Batch calls:

1. `order_input {product: 'fertilizer-n', quantity: 100}` → `ok: true`, `code: 'PARTIAL_FILL'`, `status: 'partial'`.
2. `plant_field {fieldId: 'F-999', cropId: 'corn', seed_units: 1000, acres: 10}` → `ok: false`, `code: 'UNKNOWN_FIELD'`.

Observed state movement from call 1:

| Field | Pre-batch | Post-batch |
|---|---|---|
| `finance.cashCents` | 10,000,000 | 9,995,545 (−4,455) |
| `ledger.postings.length` | 1 | 2 |
| `ledger.nextPostingSequence` | 2 | 3 |
| `scheduled.length` | 0 | 1 |
| `notices.length` | 0 | 1 |
| minted order | — | `PO-000002`, lot `L-PO-000002`, `dueDay: 2`, `etaTick: 4`, `amountCents: 4455` |

The first handler therefore really minted an output (a paid pending input lot) before the second handler failed with `UNKNOWN_FIELD`.

### Case B — operating-line draw (finance enterprise)

Batch calls:

1. `borrow_operating_line {amountCents: 100000}` → `ok: true`, `code: 'OK'`.
2. `harvest_field {fieldId: 'F-001'}` → `ok: false`, `code: 'FROST_RISK'`.

Observed: cash 10,000,000 → 10,100,000, debt 0 → 100,000, ledger postings 1 → 2, state hash changed. This is a real cash/receivable mint.

### Case G — machinery sale (machinery enterprise)

Batch calls:

1. `sell_machine {machineId: 'combine_class7'}` → `ok: true`, `code: 'OK'`.
2. `harvest_field {fieldId: 'F-001'}` → `ok: false`, `code: 'FROST_RISK'`.

Observed: cash 10,000,000 → 10,785,250, NAV 22,137,700 → 22,097,950 (delta −39,750), ledger postings 1 → 2, state hash changed. This case is also used to test NAV drift in [05-nav-unchanged.md](05-nav-unchanged.md).

## Verdict

**Pass (non-vacuous).** In every probed batch the first enterprise genuinely created state — a paid pending input lot, a loan draw, or a cash/asset sale — before the injected rejection in the second enterprise.

## Evidence class

`doc-verified`, `source-verified`, `runtime-probed`.
