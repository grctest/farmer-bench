# Stage 8 — Evidence and settlement

**Verdict: WORKS-WITH-GAP.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/finance.md#Ledger` / `#Idempotent settlement and observation parity`:
balances are ledger projections, postings balance, and once-key guards dedupe
settlement. `lat.md/finance.md` also notes probe recording is gated by
`assertProbeAuthorized` and "no probe has been run". `lat.md/simulation.md#Determinism`
makes seeded draws byte-replayable.

## What works — observable, deterministic, deduped

- Every fact in the persona's chain is exposed without hidden state:
  `get_machinery_status` (`registry/machinery.ts:638` + fuel fields :727–747),
  `get_inventory` (`registry/observe.ts:421`), `buildObservation.fuel`
  (`observe.ts:266–302`), `get_work_orders` / `get_work_order_resume`
  (`registry/scheduler.ts:1176`, `registry/observe.ts:450`),
  `get_financial_report(category='fuel'|'fuel_expense')`
  (`registry/observe.ts#financialReportTool`, :194–303), and the
  `FUEL_RESERVE_LOW` / `FUEL_EMPTY` / `FUEL_DELIVERED` notices
  (`machinery-system.ts:2320–2340`, :1193–1203;
  `scheduler/index.ts:1064–1068`).
- Determinism: tank arithmetic is hundredth-litre/integer-cent rounded
  (`machinery.ts#fuelBurnAgainstReserve:1506`, `#fuelConsumptionPosting:1360–1367`);
  all draws are on named streams (`lat.md/simulation.md#Determinism`). The same
  seed reproduces the farm byte for byte (README).
- Once-only guards exist where settlement is keyed:
  `engine/fuel-pricing.ts#postFuelTankLeakCostOnce` (:262–308) uses
  `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` (`engine/ledger.ts`) with a
  tank/year/day key; `deliverDueFuel` (`machinery-system.ts:1149–1155`) skips
  a delivery whose `inventoryLotId` already exists.

## What is broken or missing for the agent

- **No tank-to-ledger reconciliation evidence.** There is no committed probe that
  asserts the identity `(opening tank + refuels − applied burn = closing tank)` and
  `('fuel' + 'fuel_expense' debits = burned litres × one delivered price)` for one
  machine over a fixed-seed week. The H1 double posting is deterministic and
  individually balanced, so it passes every existing hash/parity check and is
  invisible in a NAV-only year-end aggregate. This is an **evidence gap**, not a
  claim that a probe was run: the fixed-seed dispatcher probe described in the
  prompt was **not re-probed** in this audit (operator constraint), so runtime
  behaviour rests on the prior report as a historical lead only.
- The ledger legs are split across two expense accounts (`fuel`, `fuel_expense`),
  so a report filtered to one account understates fuel cost; the agent must sum
  both manually, and no tool publishes the sum.
- Prior report's stage 8 claimed the chain "is auditable" via those tools; that
  remains true for individual facts, but no artifact proves the *settlement
  identity*, which is the lens of this audit.

## Fix (summary; full fix in findings-and-fixes.md)

After H1 is fixed, add a fixed-seed dispatcher probe (operator-authorized) that
replays `createRun({seed:'1'}) → createSession → invokeTool(refuel/end_phase)`
and asserts the two identities above, failing on any `inventory` credit without a
matching debit. Publish the reconciled fuel cost as a single observation field.
