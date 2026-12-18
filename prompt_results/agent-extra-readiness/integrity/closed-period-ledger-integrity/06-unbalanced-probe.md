# Stage 6 — Unbalanced probe

**Question.** Inject an unbalanced posting: is it rejected or silently accepted?

**Verdict.** Rejected, before any state mutation. The rejection is a plain `TypeError`; at a tool boundary that would be classified as `HARNESS_ERROR` (F2), but the ledger itself never accepts the posting.

## How the probe is possible

There is no public tool that accepts raw ledger entries. `postLedgerEntry` is an engine function exported through the public API (`src/farmbench/public/engine.ts`:712, `engine-finance.ts`:136) but it is not a tool, so an agent playing a season cannot submit an arbitrary posting. The only legitimate probe points are:

- the helper-level probe in `tests/unit/engine/ledger.test.ts`:68–94 (read as a committed artifact; not executed here), and
- code review of any engine caller that constructs entries.

## Static result of the probe

`src/farmbench/engine/ledger.ts#postLedgerEntry` (ledger.ts:150–266):

1. `validatePostingEntries(entries)` (175; implementation 664–683) rejects fewer than two entries, unknown account ids, a repeated account, and non-positive or non-safe-integer amounts.
2. It reduces debits and credits (176–186) and throws `TypeError('ledger posting is not balanced: debits X != credits Y')` when they differ (187–191).
3. Only then does it map the accounts (193–213), allocate a sequence (215–248) and build the new ledger (249–265).

The function is pure: the input `LedgerState` is immutable and the `next` object is constructed after the throw. A rejected posting therefore leaves no partial state. `tests/unit/engine/ledger.test.ts` asserts this for unbalanced, unknown-account, repeated-account and zero-amount entries (lines 68–94); `tests/property/engine/ledger.test.ts`:68–98 generates random account pairs and amounts and asserts every accepted stream reconciles.

On the read side, `assertLedgerBalanced` (ledger.ts:438–514) re-validates every persisted posting and its entries, so an unbalanced posting forged into a snapshot fails the invariant hub at the next validated boundary (`state/invariants.ts`:1234).

## What works

- An unbalanced posting is rejected, not silently accepted.
- Entry-shape checks close the cheap evasions (same-account debit/credit, zero or negative amounts, unknown accounts).
- The journal/account-row reconciliation means a caller cannot balance the totals by editing a stored account row instead of posting.

## What is broken or missing

**F2 (High).** If a tool ever did trigger an unbalanced posting, the thrown `TypeError` would be classified by `src/farmbench/tools/tool-codes.ts#classifyToolError` (tool-codes.ts:1017–1031) as `HARNESS_ERROR` with `harness: true`, the dispatcher would record a harness fault (dispatcher.ts:1555–1574), and the attempt would end as `agent_failure/harness_error` (session.ts:1358–1359). That is the correct classification for a genuine programmer error, but it means there is no agent-visible "posting rejected, retry" outcome for ledger refusals.

## How to fix

- No change is needed to the balance enforcement.
- If ledger refusals are meant to be agent-visible, throw a typed engine error (e.g. `PERIOD_CLOSED` for the close and a registered validation code for imbalance) rather than `TypeError`; otherwise document that any ledger refusal is a harness fault by design.

## Evidence used

- source-verified: ledger.ts:150–266, 438–514, 664–683; tool-codes.ts:1017–1031; dispatcher.ts:1555–1574; session.ts:1358–1359; invariants.ts:1234.
- committed-artifact: `tests/unit/engine/ledger.test.ts`:68–94; `tests/property/engine/ledger.test.ts`:68–98.
- No runtime probe was executed (operator brief: no tests).
