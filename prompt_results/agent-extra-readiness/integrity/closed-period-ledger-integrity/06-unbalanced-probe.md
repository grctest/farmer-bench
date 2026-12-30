# 06 — Unbalanced probe

**Stage question:** inject an unbalanced posting; is it rejected or silently accepted?

## What works (runtime-probed + test-verified)

Direct probe (`probes/probe-closed-period.seed1.ts`) called
`postLedgerEntry(createLedgerState(), clock, 'unbalanced probe', [debit cash 100, credit
crop_sales 99])`:

- threw `TypeError: ledger posting is not balanced: debits 100 != credits 99`;
- the source ledger was unchanged (`postings.length === 0`), because the balance check runs before
  the new accounts/postings object is built.

Other invalid shapes are also rejected by `validatePostingEntries` before mutation: unknown
account, repeated account, one-entry posting, zero/negative amount (covered by
`tests/unit/engine/ledger.test.ts` and `tests/unit/engine/ledger-invariant-journal.test.ts`).

No public tool offers a raw ledger-injection seam, so an agent cannot submit an unbalanced posting
through the registry: every money tool goes through `postLedgerEntry`, which enforces the same
invariant.

## What is broken or missing

- **The refusal is a raw `TypeError`**, which the dispatcher classifies as `HARNESS_ERROR`
  (`src/farmbench/tools/tool-codes.ts#classifyToolError` line 1103 -> `{ code: 'HARNESS_ERROR',
  harness: true }`). Programmatic callers see a correct error; the benchmark harness treats the
  throw as a programming fault rather than a rejected action. For the unbalanced probe this is
  fine (it is a programming error by construction), but the same classification applies to the
  legitimate closed-ledger refusal (see 07).

## Verdict

Unbalanced postings are rejected reliably and without state mutation. Balance-side guarantee is
sound.

## Fix

- No fix needed for the balance check itself.
- (Related) Distinguish the closed-period refusal (a legitimate domain rejection) from a genuine
  programming fault by using a `FarmBenchError` subclass/code as proposed in F4.

