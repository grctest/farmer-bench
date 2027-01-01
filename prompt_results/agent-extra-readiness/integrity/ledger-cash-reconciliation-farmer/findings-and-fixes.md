# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md`.

Method: static source verification plus a fixed-seed (`--seed 1`) public
dispatcher probe (`probes/probe-ledger-cash.seed1.ts` /
`probes/probe-ledger-cash.seed1.out`) and the committed seed-1 reference
artifact `docs/reference/scripted-year-baseline.json`.

## Confirmed non-defects (the suspected seam is live)

- **`assertLedgerBalanced` is invoked on every posting.** `postLedgerEntry`
  (`src/farmbench/engine/ledger.ts:264`) calls it on each append, and
  `assertLedger` (`src/farmbench/engine/state/invariants.ts:1311`) calls it
  from the hub. Live callers: `ledger.ts:264,614`,
  `state/invariants.ts:1311`, `runner/scripted.ts:984`,
  `_elysia/app/src/routes/runs.ts:908`.
- **The hub runs after every state-changing tool call.**
  `src/farmbench/runner/dispatcher.ts:1660` calls
  `assertStateInvariants(nextState)` and rejects with
  `VALIDATION_ERROR / INVARIANT_VIOLATION` on failure. Probe confirmed a +1c
  tamper of `finance.cashCents` throws
  `ledger cash must equal the finance cash balance` and a +1c tamper of the
  `cash` account row throws `ledger does not balance`.
- **Mid-day postings are not unchecked.** `runTick` calls
  `assertSummaryInvariants` on every tick (`src/farmbench/engine/tick.ts:109`),
  whose first check is ledger cash equality (`invariants.ts:286`); the full hub
  also runs inside `endPhase` before the tick when validating
  (`facade.ts:337`).
- **Deferred-pay settlement is live at Night/evening.**
  `settleDueForwardContracts` has a live caller at
  `src/farmbench/engine/market-system.ts:569` and is exercised by the probe
  (delivery receivable 460,000c, settlement cash 460,000c, contract `settled`).
- **Term-loan issuance is live at Night.**
  `settleDueCreditDisbursements` has a live caller at
  `src/farmbench/engine/finance/lending-night.ts:113` and was exercised by the
  probe (day-13 Night issue of 800,000c to `cash`/`term_loan`).

## Findings

### F-01 (Low) — No first-class reconciliation surface in observation

- **Evidence:** `probes/probe-ledger-cash.seed1.out` →
  `orientation.observationHasLedgerField: false`; `observationFinance` exposes
  only `cashCents`, `debtCents`, `operatingLineCents`, `navCents`.
  `get_balance_sheet` is the only way to read the ledger `cash` row
  (`trialBalance`), so an agent must make two calls and compare by hand.
- **Location:** `src/farmbench/engine/observe.ts#buildObservation` (finance block
  at line 6053) and `src/farmbench/tools/registry/observe.ts#get_finance`
  (line 698).
- **Fix:** in `buildObservation`'s `finance` block add
  `ledgerCashCents: accountBalanceCents(state.ledger, 'cash')` and
  `cashReconciled: accountBalanceCents(state.ledger, 'cash') === state.finance.cashCents`.
  Mirror the two fields in the `get_finance` tool data. No mutation, no business
  logic change; both read the existing authoritative helper.

### F-02 (Low) — Receivables and payables are invisible in the default observation

- **Evidence:** the probe's deferred-pay delivery left
  `accountBalanceCents(state.ledger,'receivables') === 460000` at day 1 evening,
  while `get_observation.finance` has no receivables field (only visible via
  `get_balance_sheet.trialBalance`). The agent must know to look there to see an
  open deferred payment.
- **Location:** `src/farmbench/engine/observe.ts#buildObservation` (finance
  block, line 6053).
- **Fix:** add `receivablesCents: accountBalanceCents(state.ledger, 'receivables')`
  and `accountsPayableCents: accountBalanceCents(state.ledger, 'accounts_payable')`
  to `finance` (or a small `ledgerBalances` read-only summary). Optionally expose
  them in `get_finance` as well.

### F-03 (Low) — Per-tick summary tier does not re-check journal projection

- **Evidence:** `assertSummaryInvariants`
  (`src/farmbench/engine/state/invariants.ts:282`) checks only the cash equality
  and safe-integer counters; `assertLedgerBalanced` is only called from
  `postLedgerEntry` (`ledger.ts:264`) and the full `assertLedger` hub
  (`invariants.ts:1311`). Any direct write to `ledger.accounts` that bypasses
  `postLedgerEntry` would not be caught until the full hub at Night/validate.
- **Location:** `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`.
- **Fix (optional, cost-aware):** either call `assertLedgerBalanced` in the
  summary tier (O(postings), may be too expensive per tick) or add a cheap
  O(accounts) check that the account debits/credits totals equal the journal
  totals without re-validating every posting. If left as is, document that
  `postLedgerEntry` is the sole ledger writer and the full hub runs at Night.

### F-04 (Info) — `request_credit` response omits the post-down-payment cash balance

- **Evidence:** `probes/probe-ledger-cash.seed1.out` →
  `deferredPayAndTermLoans.cashUnchangedOnRequest: false`,
  `downPaymentPostedCents: 200000`, `downPaymentPct: 20`. Cash fell by 200,000c
  on the request, but the response data has no `cashCents` field.
- **Location:** `src/farmbench/tools/registry/finance-credit.ts#request_credit`
  (response object built in the handler around the `OK` return).
- **Fix:** include
  `cashCents: accountBalanceCents(state.ledger, 'cash')` (and the ledger balance
  if desired) in the success payload so the agent can verify the reconciliation
  without a second call. The down-payment design itself is documented in
  `lat.md/finance.md` and is not a defect.

### F-05 (Out of lens, note only) — seed-1 reference year is unprofitable

- **Evidence:** `docs/reference/scripted-year-baseline.json`,
  seed-1 attempt: `profitCents: -23045970`, `harvestedCropLots: 0`,
  `terminalNavCents: 12064668`, while all 12 mechanic scenarios report
  `ledgerBalanced: true`.
- **Note:** The audit brief explicitly excludes broad profitability from this
  ledger-cash lens. Recorded so a reader does not equate `ledgerBalanced: true`
  with a profitable farming year. No reconciliation fix is implied.

## Summary

No high-severity reconciliation defect was found: ledger cash equals
`finance.cashCents` after every probed posting, failed tamper checks, and the
committed year-scale scenario evidence is balanced. The remaining work is
observability (F-01, F-02), a low-risk defense-in-depth tier (F-03), and a small
response-parity improvement (F-04).


## Implementation status (2026-12-31)

All implementation findings from this report (F-01 through F-04) are now
implemented and verified against the current tree. F-05 is an out-of-lens
context note and requires no code change.

### F-01 (Low) — No first-class reconciliation surface in observation

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/observe.ts#buildObservation` — the `finance` block now
    publishes `ledgerCashCents` (via `accountBalanceCents(state.ledger, 'cash')`)
    and `cashReconciled` (`ledgerCashCents === state.finance.cashCents`); the
    `Observation.finance` interface gains both optional derived fields.
  - `src/farmbench/tools/registry/observe.ts#get_finance` — mirrors both fields
    in its tool payload.
- **Test/probe evidence:**
  - `tests/unit/engine/ledger-cash-observation-surface.test.ts` (5/5 pass):
    `buildObservation publishes ledger cash and reconciliation flag` and
    `get_finance exposes the same reconciliation fields`.
  - Fresh `--seed 1` probe (`probes/probe-ledger-cash.seed1.after-fix.out`):
    `orientation.observationFinance` has `ledgerCashCents: 10000000` and
    `cashReconciled: true`; `orientation.getFinance` has the same fields.
- **Intentional behavior change:** observation and `get_finance` payloads gain
  read-only derived fields; no mutation or business logic changed.

### F-02 (Low) — Receivables and payables are invisible in the default observation

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/observe.ts#buildObservation` — the `finance` block now
    publishes `receivablesCents` and `accountsPayableCents` from
    `accountBalanceCents(state.ledger, 'receivables' | 'accounts_payable')`.
  - `src/farmbench/tools/registry/observe.ts#get_finance` — mirrors both fields.
- **Test/probe evidence:**
  - `tests/unit/engine/ledger-cash-observation-surface.test.ts`:
    `observation publishes an open receivable without moving cash` passes
    (42,000c receivable visible with cash unchanged/reconciled).
  - Fresh `--seed 1` probe: `orientation.observationFinance.receivablesCents: 0`,
    `accountsPayableCents: 0`; `getFinance` mirrors them.
- **Intentional behavior change:** observation and `get_finance` expose the two
  ledger asset/liability balances directly.

### F-03 (Low) — Per-tick summary tier does not re-check journal projection

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` — now
    calls `assertLedgerBalanced(state.ledger)` on every tick, so a forged or
    direct-written ledger account row is rejected at the phase boundary instead
    of waiting for the Night-close hub.
- **Test/probe evidence:**
  - `tests/unit/engine/ledger-cash-observation-surface.test.ts`:
    `summary tier rejects a balanced forged account row` passes with
    `/does not match its journal/`.
  - `tests/unit/engine/every-tick-validation.test.ts` (9/9 pass) and
    `tests/unit/engine/invariant-hardening.test.ts` (7/7 pass) remain green;
    `tests/unit/engine/ledger-invariant-journal.test.ts` (5/5 pass).
- **Intentional behavior change:** the per-tick summary tier now pays an
  O(postings) ledger projection check (measured ~64 ms for 1,460 checks over
  300 postings). This is still far cheaper than the O(state) full hub and
  closes the direct-row-write gap.

### F-04 (Info) — `request_credit` response omits the post-down-payment cash balance

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/tools/registry/finance-credit.ts#request_credit` — the
    success payload now includes `cashCents` computed from
    `accountBalanceCents(feeLedger, 'cash')` after the down-payment/guarantee
    postings.
- **Test/probe evidence:**
  - `tests/unit/engine/ledger-cash-observation-surface.test.ts`:
    `request_credit reports the post-down-payment cash balance` passes.
  - Fresh `--seed 1` probe: `deferredPayAndTermLoans.creditData.cashCents: 11065648`
    (matching the post-down-payment ledger cash balance).
- **Intentional behavior change:** response payload parity only; no lending
  logic changed.

### F-05 (Out of lens, note only) — seed-1 reference year is unprofitable

- **Status:** Informational, no defect; no code change required.
- **Note:** preserved unchanged from the original audit. `ledgerBalanced: true`
  does not imply a profitable year, and this lens does not change profitability.
