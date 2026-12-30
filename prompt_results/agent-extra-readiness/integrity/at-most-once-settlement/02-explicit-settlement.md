# Explicit settlement

## Scope

Call the explicit ecosystem-credit settlement tool; does it pay once and write `note: 'credits settled'`?

## Implementation traced

`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (`settle_ecosystem_credits`, order 125, phase `*`) checks, in order:

1. record exists (`UNKNOWN_RECORD`),
2. record status is `verified` (`NOT_VERIFIED`),
3. `ecosystemCreditsSettled(record)` is false (`ALREADY_SETTLED`),
4. no CRP conflict on the claim year (`PROGRAM_CONFLICT`),
5. program exists in context catalog (`UNKNOWN_PROGRAM`),
6. ledger once key `ecosystemSettlementOnceKey(record)` is unused (`ALREADY_SETTLED`),
7. payment via `ecosystemSettlementCents(record, program)` is positive (`NOTHING_TO_SETTLE`).

Only after all guards does it call `postLedgerEntry` with a `cash` debit and `other_income` credit behind the once key, update `finance.cashCents` from the ledger balance, and write `ecosystemSettlementMarker(record, state.clock)` (note `credits settled` plus typed `settledYearIndex` / `settledDay`). It returns `code: 'OK'` with `paymentCents` and the updated record.

`ecosystemCreditPaymentCents` is a pure `credits × credit_price_cents` calculator; it is reached through `ecosystemSettlementCents` and is applied exactly once because the guards run before the posting. It is not the idempotency authority.

## Probe result

On the seed-1 dispatcher state with verified record `ECO-0-2-1`:

- `settle_ecosystem_credits` returned `OK` with `paymentCents: 1166400`.
- `cash` moved `+1,166,400`; `other_income` moved `+1,166,400`.
- Exactly one ledger posting: `POST-000039`, `Ecosystem credits ECO-0-2-1`, one key `ecosystem:ECO-0-2-1:F-001:0`, entries `cash debit 1166400` / `other_income credit 1166400`.
- The returned record carried `note: 'credits settled'`, `settledYearIndex: 0`, `settledDay: 2`, `status: 'verified'`.
- A second `settle_ecosystem_credits` call returned `ALREADY_SETTLED` and added no posting.
- `assertLedgerBalanced` passed; `accountBalanceCents(cash)` equals `finance.cashCents`.

## What works

- The explicit path is idempotent: marker and once key both block the second call; the duplicate returns a visible `ALREADY_SETTLED` code rather than a silent success.
- The settlement marker is written in the same state transition as the posting; there is no early-return between posting and marker.
- The payment amount equals the quote fixed at verification (`settlementQuoteCents`) when the same program is used.

## What is broken or missing

- **Reachability blocker:** an agent cannot reach a `verified` record through the public tool surface because of the practice-evidence seam (F1 in [findings-and-fixes.md](findings-and-fixes.md)). The explicit tool itself works once a verified record exists.
- The explicit tool has no error hint when `record.status !== 'verified'`; it returns only `NOT_VERIFIED`. An agent that has just been rejected by `verify_ecosystem_credits` gets no `enablingTool` pointer, so the loop dead-ends without guidance.

## Status

- Evidence class: `runtime-probed` (`--seed 1`), `source-verified`
- Outcome: **explicit settlement passes; reachability to a verified record fails**
