# Stage 6 — Unbalanced probe

## Question

Inject an unbalanced posting: is it rejected or silently accepted?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11): `postLedgerEntry` "rejects unbalanced postings." `lat.md/finance.md#Night settlement` (lines 13–17) fixes settlement order so a bad posting cannot be hidden by reordering.

## Observed result (fixed-seed probe + test suites)

Two independent probes were run:

| Probe | Command | Observed |
|---|---|---|
| Engine API injection | `postLedgerEntry(ledger, clock, 'Unbalanced', [{cash debit 100},{crop_sales credit 99}])` in the seed-1 persona probe | **threw** `ledger posting is not balanced: debits 100 != credits 99`; journal stayed at 1 posting; `assertLedgerBalancedPasses: true` |
| Unit suite | `bun test tests/unit/engine/ledger.test.ts tests/property/engine/ledger.test.ts` | 6 pass / 0 fail; `tests/unit/engine/ledger.test.ts:56-63` asserts `/not balanced/`, plus unknown-account, repeated-account, zero-amount rejections; property suite reconciles 80 randomized posting streams |

A balanced control posting was accepted (`balancedAcceptedPostingCount: 1`), so the rejection is specific to the imbalance, not to the probe wiring.

## What works

- The rejection happens **before mutation**: the debit/credit comparison is at `src/farmbench/engine/ledger.ts:145-149`, while the account totals map is at `:151-169` and the journal append at `:180`. No partial state is produced.
- The guard is at the single posting choke point, so every one of the 100+ live callers inherits it (stage 2); there is no alternative "raw append" path into `state.ledger.postings` in `src/`.
- `assertLedgerBalanced` provides a second, independent check at the tick boundary (stage 3), so even a hand-corrupted account total is caught on the next validated tick.

## What is broken or missing for an AI agent

- **No agent-facing way to attempt this.** The probe had to import `postLedgerEntry` directly from `src/farmbench/engine/ledger.ts`; no registered tool accepts a `LedgerEntry[]` (408 tools scanned). The guarantee is enforced, but it is not an observable tool outcome an agent can test — there is no `POSTING_UNBALANCED` result code in the tool surface.
- The error is a `TypeError`, not a typed `FarmBenchError`/tool rejection (`lat.md/error-model#Error taxonomy`). If a tool ever forwards caller entries, this would be classified as a harness fault rather than an agent mistake without a mapping in `src/farmbench/tools/tool-codes.ts#classifyToolError`.
- Because the guard is local to one posting, a sequence of individually balanced postings can still retroactively rewrite the meaning of a closed period (stage 7) — balance is necessary but not sufficient for the lens.

## Fix

1. Keep the pre-mutation check; add a typed `LedgerImbalancedError` (or reuse `FarmBenchValidationError`) so a future tool route can classify it as an agent rejection instead of a harness fault.
2. If manual journaling is exposed, add the `post_journal_entry` tool with `POSTING_UNBALANCED` in `src/farmbench/tools/tool-codes.ts` and a `// @lat:` backlink to the ledger spec.
3. Add the period guard described in [F1](findings-and-fixes.md) so "balanced" and "permitted for this period" are both checked before mutation.

## Evidence citations

`src/farmbench/engine/ledger.ts#postLedgerEntry:127-181` (balance check `:145-149`, mutation `:151-180`), `#validateEntries:372-392`; `tests/unit/engine/ledger.test.ts:56-63`; `tests/property/engine/ledger.test.ts:68-98`; `src/farmbench/tools/tool-codes.ts#classifyToolError`; `--seed 1` probe fields `unbalancedProbe.balancedAcceptedPostingCount`, `unbalancedThrew`, `unbalancedMessage`, `postingsAfterUnbalancedAttempt`.
