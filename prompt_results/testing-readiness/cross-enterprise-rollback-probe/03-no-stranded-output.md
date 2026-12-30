# 3. No stranded output

## Purpose

After the injected failure, no unbacked lot, dangling work order or half-written payable may survive.

## Doc baseline

- `lat.md/state-seams.md#State seams` — seam ownership and mint-once/consume-once state contracts; optional seams are canonically omitted when absent.
- `lat.md/finance.md#Ledger` — a posting must balance, but this is a per-posting rule and does not make a batch transactional.
- `lat.md/invariants.md#Invariants#Invariant hub` — the hub checks structural bounds, ledger cash parity, uniqueness and cross-field arithmetic, but not whether a batch rolled back.
- `lat.md/persistence.md#Persistence#Canonical state and persistence` — state hashes bind a run to its bytes.

## Observed stranded outputs

### Case A — pending input order survives the crop-enterprise rejection

`order_input {product: 'fertilizer-n', quantity: 100}` produced `PO-000002` / lot `L-PO-000002`, `dueDay: 2`, `etaTick: 4`, `amountCents: 4455`, and moved cash by −4,455. The second call, `plant_field` for missing field `F-999`, returned `UNKNOWN_FIELD`. After the batch:

- `finance.cashCents` = 9,995,545 (not restored to 10,000,000);
- `ledger.postings.length` = 2 (opening + order posting);
- `scheduled.length` = 1, `notices.length` = 1;
- `stateHash` changed from `05f4e207…` to `5c44b542…`;
- `invariantsAfterBatch.ok` = `true` and the next `runTick` succeeded.

So a paid, pending input lot is stranded in `scheduled` with no consuming `plant_field` completion, and the invariant hub accepts it as structurally valid.

### Case B — loan draw survives the harvest rejection

`borrow_operating_line {amountCents: 100000}` returned `OK`; `harvest_field {fieldId: 'F-001'}` returned `FROST_RISK`. The batch left cash +100,000, debt +100,000, extra ledger posting, and a changed state hash. (NAV is unchanged because cash and debt offset; the stranded state is the debt/cash pair.)

### Case G — machinery sale survives the harvest rejection

`sell_machine {machineId: 'combine_class7'}` returned `OK`; `harvest_field {fieldId: 'F-001'}` returned `FROST_RISK`. The sale's cash proceeds and machinery removal persist, moving NAV from 22,137,700 to 22,097,950 (delta −39,750).

### Idempotency bookkeeping also survives

After both cases the session retained 4 idempotency keys for 2 calls (one `native:` key and one `raw-call-id:` key per call). A later round therefore sees the confirmed entries even though the batch as a whole failed.

## Verdict

**Fail — stranded outputs survive.** The failing batch is a half-settled batch: a paid pending order, cash/debt movement or machinery sale remains committed with no compensating undo. Ledger balance alone does not catch this because each individual posting is balanced.

## Evidence class

`doc-verified`, `source-verified`, `runtime-probed`.
