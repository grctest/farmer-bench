# 04 — Ledger, money and units

## What the docs require

- `lat.md/finance.md` (`Ledger`, line 11) says every money movement is a
  balanced posting against a fixed chart of accounts; a posting that does not
  balance is rejected outright, so no subsystem can mint or lose cents by
  forgetting a contra leg.
- `lat.md/finance.md` says `postLedgerEntry` rejects unbalanced postings and
  `assertLedgerBalanced` guards every state check.
- `lat.md/state-model.md` says money values in NAV paths pass through
  `assertSafeInteger`, so unsafe or non-integer money fails loudly.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `validatePostingEntries` | `src/farmbench/engine/ledger.ts:664` | Requires ≥2 entries, known accounts, unique accounts, positive safe-integer amounts. |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts:150` | Rejects a closed period, validates entries, enforces debit total == credit total, adds totals with `assertSafeInteger`, allocates monotonic `POST-` ids. |
| `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts:438` | Checks account totals equal, validates every journal posting, rejects unbalanced postings and duplicate/empty once keys, reconciles account rows to the journal projection, rejects unregistered accounts. |
| `assertLedger` | `src/farmbench/engine/state/invariants.ts:1310` | Calls `assertLedgerBalanced`, checks posting-id uniqueness, `nextPostingSequence`, cash == finance.cash, term-loan and operating-line ledger reconciliation. |
| `assertSafeInteger` / `addSafeIntegers` / `allocateMoney` / `applyRatioHalfEven` | `src/farmbench/core/money.ts` | Signed integer cents, overflow rejection, largest-remainder allocation, exact half-even ratio application. |
| `CANONICAL_UNITS` and converters | `src/farmbench/core/units.ts` | Canonical unit vocabulary and exact conversion factors. |

## Runtime probes (`runtime-probed`)

### Ledger posting and balance

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| Balanced $1.00 posting | `postLedgerEntry` + `assertLedgerBalanced` | 1 posting, no throw | pass |
| Debit 100 vs credit 99 | `postLedgerEntry` | `TypeError: ledger posting is not balanced: debits 100 != credits 99` | rejected |
| Negative amount (-1) | `validatePostingEntries` | `TypeError: ledger entry amount must be a positive safe integer` | rejected |
| Zero amount | `validatePostingEntries` | same | rejected |
| Fractional amount (1.5) | `validatePostingEntries` | same | rejected |
| Unsafe amount (2^53) | `validatePostingEntries` | same | rejected |
| Unknown account | `validatePostingEntries` | `TypeError: unknown ledger account: not_an_account` | rejected |
| Duplicate account in one posting | `validatePostingEntries` | `TypeError: ledger posting repeats account: cash` | rejected |
| Single-entry posting | `validatePostingEntries` | `TypeError: ledger posting requires at least two entries` | rejected |
| Account sum overflow (max safe + 1) | `assertSafeInteger` in `postLedgerEntry` | `RangeError: value must be a safe integer` | rejected |
| Forged account row (+1 debit) | `assertLedgerBalanced` | `TypeError: ledger does not balance: debits 101 != credits 100` | rejected |
| Forged posting entry (credit 99) | `assertLedgerBalanced` | `TypeError: ledger posting POST-000001 is not balanced` | rejected |
| Duplicate `onceKey` in journal | `assertLedgerBalanced` | `TypeError: duplicate ledger once key K` | rejected |
| Duplicate **zero-value** account row | `assertLedgerBalanced` | **no throw** | **accepted — F5** |

### Money and units

| Probe | Result | Verdict |
|---|---|---|
| `moneyFromCents(-100)` | returns `-100` (signed money is permitted by design) | pass |
| `moneyFromCents(1.5)` | `RangeError: cents must be a safe integer` | rejected |
| `moneyFromCents(2^53)` | `RangeError: cents must be a safe integer` | rejected |
| `addSafeIntegers(MAX_SAFE_INTEGER, 1)` | `RangeError: sum must be a safe integer` | rejected |
| `allocateMoney(100, [1, -1])` | `RangeError: money allocation weights must not be negative` | rejected |
| `applyRatioHalfEven(MAX_SAFE_INTEGER, 2, 1)` | `RangeError: result must be a safe integer` | rejected |
| Unit round-trips (`acres`, corn bushels, US gallons) | `40`, `1000`, `100` exactly | pass |

## Finding F5 — duplicate zero-value account rows pass

`assertLedgerBalanced` iterates `ledger.accounts` and compares each row to the
journal projection, deleting the matched id from `fromJournal`, but it does
not reject a duplicate row with the same `accountId`. A duplicate row with
zero debits/credits (e.g. a cloned untouched account) passes because both
copies compare equal to an empty projection. The live ledger helpers never
create such rows, so this is a forged/migrated-state hole rather than a
normal-path bug.

### Exact fix

In `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, track seen account
ids before the journal match:

```ts
const seenAccounts = new Set<string>();
for (const account of ledger.accounts) {
  if (seenAccounts.has(account.accountId)) {
    throw new TypeError(`duplicate ledger account row: ${account.accountId}`);
  }
  seenAccounts.add(account.accountId);
  // existing expected-vs-actual comparison
}
```

Optionally also assert that the set of ledger account ids equals
`CHART_OF_ACCOUNTS.map((account) => account.id)` so missing/extra zero rows
are caught at the hub boundary as well.

## Evidence

- `runtime-probed`: all table rows above (ledger fixtures and direct money /
  unit helper calls).
- `source-verified`: `ledger.ts:126-265`, `ledger.ts:438-515`,
  `ledger.ts:664-683`, `invariants.ts:1310-1360`, `core/money.ts`,
  `core/units.ts`.
- `doc-verified`: `lat.md/finance.md` (`Ledger`), `lat.md/state-model.md`.

## Post-implementation resolution

`assertLedgerBalanced` now rejects duplicate account rows by `accountId`,
closing the duplicate-zero-row finding (canonical F7). Regression case in
`tests/unit/engine/invariant-hardening.test.ts`.
