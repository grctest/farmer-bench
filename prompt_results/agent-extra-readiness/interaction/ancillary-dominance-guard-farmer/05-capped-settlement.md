# Stage 5 — Capped settlement

## Question

Does a capped-but-accepted ancillary call post real cash/receivables rather than zero or a notice, including when the phase cap is fully exhausted or the job is loss-making?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11`: "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data` rather than as a failure that would roll the posting back." `lat.md/finance.md#Ledger:7-11` requires every money movement to be a balanced posting, and `lat.md/finance-night.md#Night finance internals:1-5` describes nightly settlement; `lat.md/scoring.md#NAV and outcomes:7-11` says NAV reads these balances directly.

## Live settlement chain

`src/farmbench/tools/registry/finance.ts#recordAncillaryIncome`:

1. `marginCents = customWorkMarginCents({rateCents:1, units:recordedCents, fuelCents, laborCents, wearCents, travelCents})` (`:1904-1911`) — revenue equals the **capped** amount, costs are then subtracted.
2. `liabilityCents = Math.min(recordedCents, customWorkLateLiabilityCents(...))` (`:1900-1903`) caps late-work liability by what was actually earned.
3. `netCents = marginCents - liabilityCents` (`:1912`).
4. `postLedgerEntry(state.ledger, state.clock, 'Record ancillary custom work', entries)` (`:1930-2008`) posts `cash` debit/credit for `netCents`, cost debits to `fuel`/`labor`/`repairs`/`contractor_expense`, a `custom_work` credit for `recordedCents`, and a `losses` debit for liability.
5. `state.finance.cashCents` is reset from `accountBalanceCents(ledger,'cash')` (`:2009-2015`) and the seam accumulates `incomeCents` (`:2034-2045`).

## What works

- **Capped call posts cash.** Probe B1 n1: gross `10000`, cap `6000`, `recordedCents: 6000`, `netCents: 6000`, cash `10000000` → `10006000`, `code: 'OK'`.
- **Costed capped call posts a balanced set.** Probe I1 first call: `recordedCents: 6000`, `costCents: 2000`, `netCents: 4000`, `cash:debit:4000`, `fuel:debit:1000`, `labor:debit:500`, `repairs:debit:200`, `contractor_expense:debit:300`, `custom_work:credit:6000`; `assertLedgerBalanced` returned `true`.
- **Fully blocked call still posts a real loss.** Probe I1 second call: `recordedCents: 0`, `dominanceBlocked: true`, `netCents: -2000`, `cash:credit:2000` with the same cost debits and no `custom_work` credit; `code:'OK'`, `status:'ok'`, no strikes. This is a notice-plus-cost result, not a rollback.
- **Season-scale cash reaches the ledger.** Probe H1: after 366 days, `cashDelta: 6326876` cents and `navDelta: 6021892` cents; NAV follows cash because the ledger is the source of truth.
- The zero-cost, zero-recorded early return at `finance.ts:1913-1929` still returns `OK` with `cappedCents: grossCents`, so a fully clipped call is distinguishable in `data` without a rejection.

## What is broken or missing for an AI agent

- **No receivables.** Despite the lens wording "cash/receivables", capped ancillary work is always cash-immediate; there is no receivable/valuation path analogous to `fsaReceivableValuation` or `deferredSaleClawbackCents`. The `custom_work` income account is credited at posting time and picked up by tax-night settlement (`finance/tax-audit-night.ts:51`), but `state.extendedSystems.ancillary` is not a NAV bucket on its own — if the cash is later drawn down, the season income record alone does not preserve value.
- **The response's `cappedCents` changes meaning between branches.** The early return sets `cappedCents: grossCents` (`:1922`) while the normal return sets `cappedCents: grossCents - recordedCents` (`:2065`). For a fully blocked call with costs, `cappedCents` is the full gross; for a fully blocked zero-cost call it is also full gross; consistent here, but an agent cannot infer `recordedCents` from `cappedCents` alone across branches.
- **The posted amount can be silently zero with no seam update.** In the early return (`:1913-1929`) the `ancillary` seam is not updated, so `recordedThisPhaseCents` stays at its prior value; that is correct for zero income but means a fully blocked call leaves no marker that the agent attempted it (only a notice when `alreadyRecorded === 0`).

## Fix

1. Keep the balanced cash posting, and if ancillary work may be deferred, add a `customWorkReceivable` seam with a due day and settle it in `finance/transfers-night.ts` alongside other receivables; otherwise document explicitly that ancillary settlement is cash-immediate.
2. Normalize `cappedCents` to `grossCents - recordedCents` in both result branches and add `recordedCents`/`netCents`/`remainingPhaseCapCents` to the early-return `data`.
3. Record an attempt counter on the `ancillary` seam (even for zero income) so a fully blocked call is observable without relying on notice volume.

## Evidence citations

`src/farmbench/tools/registry/finance.ts#recordAncillaryIncome:1900-2073`; `src/farmbench/engine/state/types.ts:219-225`; `src/farmbench/engine/finance/tax-audit-night.ts:51`; probes `B1`, `I1`, `H1`; `lat.md/enterprise-economics.md#Ancillary income:11`, `lat.md/finance.md#Ledger:7-11`.
