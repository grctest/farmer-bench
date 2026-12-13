# Ledger and money

Every money movement is a balanced double-entry posting; the invariant gate must reject anything the writer would not have produced. Overall result: **partially functional** — the writer is strict, the validator is not as strict as the writer.

Docs: [[finance#Finance and capital#Ledger]], [[finance#Finance and capital#Obligations, tax, and bankruptcy]], [[core-primitives#Core primitives#Money and rounding]], [[core-primitives#Core primitives#Units]], [[invariants#Invariants#Invariant hub]].

## Ledger writer (authority)

`src/farmbench/engine/ledger.ts#postLedgerEntry` (147-257):

- Refuses a closed ledger (`ledger.closed === true`, 160-164).
- `validateEntries` (604-623): at least two entries; account id must exist in `CHART_OF_ACCOUNTS`; no account repeated in one posting; amount a positive safe integer.
- Requires debits == credits (166-181).
- Maintains per-account totals by folding entries (183-201) with `assertSafeInteger` on each total.
- Allocates a monotonic `POST-` sequence that cannot reuse a removed id (203-239), rejects exhaustion at `MAX_SAFE_INTEGER`, and re-runs `assertLedgerBalanced(next)` before returning (255).
- `onceKey` idempotency is checked against the journal before posting (154-159).

`payOrAccrue` (365-406) books the full liability: cash covers what it can and the remainder credits `accounts_payable`, so a cashless farm cannot truncate a fine. `postCappedLiabilityOnce` (318-354) validates whole cents and the cap and posts once per key.

## Ledger invariant

`src/farmbench/engine/ledger.ts#assertLedgerBalanced` (429-459): sums all account debits/credits and requires equality; then requires each posting's entries to balance.

`src/farmbench/engine/state/invariants.ts#assertLedger` (1137-1175) adds: cash account == `finance.cashCents` (1139-1141), posting id uniqueness (1142-1156), `nextPostingSequence` ahead of the highest `POST-n` (1157-1165), and `term_loan` account == sum of `finance.termLoans[].balanceCents` (1166-1174).

### Gaps

- **`F-02` (medium): account rows are never reconciled against the journal.** A persisted ledger whose `accounts[]` totals disagree with the sum of its postings passes as long as global debits == credits. Example: add 100 to `cash.debitsCents` and 100 to `inventory.creditsCents`; totals stay equal, cash parity can be kept by also editing `finance.cashCents`. NAV, P&L and balance-sheet reports read `accounts[]` (`ledger.ts#balanceSheetCents`, 496-514), so a forged row silently changes valuation. Fix: recompute per-account debits/credits from `postings` and compare.
- **`F-02`: per-posting writer validation is not repeated.** A corrupted posting with a negative or zero amount, a repeated account, or an unknown account passes `assertLedgerBalanced` if its sums happen to balance, even though `postLedgerEntry`/`validateEntries` would reject it. Fix: export the per-entry checks and call them from the invariant path.
- **`F-02`: `onceKey` uniqueness is not checked.** Duplicate or forged `onceKey`s pass; a forged key can suppress a later legitimate once-only posting (`hasLedgerOnceKey`).
- **`F-03` (medium): `finance.operatingLineCents` is not reconciled to the `operating_loan` account, and `finance.debtCents` is reconciled to nothing.** Only `term_loan` has parity. `finance.debtCents` must equal the sum of term loans plus the operating line (plus any other liability) for the bankruptcy/NAV reads to be trustworthy. `TermLoanState.microInterestChargedThroughDay`, `taxPrepaidCents`, `taxLastFiled` and `taxAuditedYear` are also unvalidated (`src/farmbench/engine/state/invariants.ts:1178-1233`).
- Posting `tick`/`day`/`phase` are not validated against the clock, and a closed ledger's `closedAtTick` is not required to be >= every posting tick. Low.
- `state.obligations` entries are only swept for id uniqueness and non-negative `amountCents`; `kind` and `dueDay` are unchecked. Low.

## Money primitives

`src/farmbench/core/money.ts`:

- `assertSafeInteger` (22-27) rejects non-safe integers (this rejects `NaN`, `Infinity` and fractions) and normalizes `-0` to `0`.
- `roundHalfEvenRatio` (56-78) uses bigint intermediates, rejects a zero denominator, and implements ties-to-even with correct sign handling.
- `applyRatioHalfEven` (81-99) asserts every operand and re-asserts the rounded result, so overflow fails loudly.
- `allocateMoney` (102-161) validates the total and every weight (non-negative safe integers), requires a positive total weight, distributes by largest remainder with index tie-breaks, and returns branded money that sums exactly.
- `formatCents` (164-172) formats through bigint, never a float.

No gap found: the money helpers are strict, and negative money is deliberately valid while physical quantities go through `assertNonNegativeInteger` (34-42).

## Unit primitives

`src/farmbench/core/units.ts`:

- `CANONICAL_UNITS` (13-20) is the spelling authority; `BUSHEL_WEIGHT_POUNDS` (29-37) fixes test weights.
- Every conversion funnels through `convertByFactor` (213-218), which calls `assertFiniteNumber` on both the input and the product, so an unknown crop weight or overflow becomes a typed rejection rather than `NaN`.
- `toScaledInteger`/`fromScaledInteger` (185-210) require a finite value and a positive safe-integer scale and round half-even.

No gap found in the primitives themselves; see `F-05` for state validators that do not use these guards.
