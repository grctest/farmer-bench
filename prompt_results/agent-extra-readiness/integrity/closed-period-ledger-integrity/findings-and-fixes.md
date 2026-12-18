# Findings and fixes

Lens: every posting keeps double-entry balance, and a closed period cannot be mutated later.

**Counts: Critical 0 · High 3 · Medium 3 · Low 3.**

Every finding cites a file/symbol pair and its live-caller chain. No probe was executed: the operator brief forbids tests, benchmarks and season simulations, so all evidence is source-verified, static-chain or committed-artifact.

| ID | Severity | Stage | Finding |
|---|---|---|---|
| F1 | High | 5, 7 | The closed-period seal is discarded by the next posting; the year marker is never consulted by a posting path |
| F2 | High | 2, 6, 7 | A post-close posting throws a bare `TypeError`, classified as `HARNESS_ERROR`, which can invalidate the attempt |
| F3 | High | 5 | Closing entries are indistinguishable from operating entries: they zero tax-measured income and year-to-date P&L reports |
| F4 | Medium | 5, 7 | Marker, watermark and trial balance are three disagreeing "closed" authorities with no invariant |
| F5 | Medium | 1, 4 | No trial balance or closed-period status in the agent's default observation; `get_credit_status` does not surface them |
| F6 | Medium | 5, 7 | `close_period` has no day guard and is irreversible per year; no reopen exists despite UI copy |
| F7 | Low | 8 | Persisted `closed`/`closedAtTick` fields are not shape-validated |
| F8 | Low | 5 | `closePeriod` can advance the watermark with no journal posting when P&L is zero |
| F9 | Low | 2 | Two published ledger helpers have no caller anywhere in the repository |

---

## F1 — High — The closed-period seal is discarded by the next posting

**Statement.** `closePeriod` sets `closed: true` and `closedAtTick`, but `postLedgerEntry` returns a new `LedgerState` without those fields. The first posting at any later tick silently reopens the ledger. The per-year `period_closed:<year>` marker is not consulted by any posting path, so there is no record that survives the reopen except a display string. The documented guarantee "Closing a period freezes further postings" (`lat.md/finance.md`, finance.md:15) holds only for postings at or before the closing tick.

**Evidence.**

- `src/farmbench/engine/ledger.ts#postLedgerEntry` (ledger.ts:150–266): closed check at 161–168; the returned state at 259–263 is `{ accounts, postings, nextPostingSequence }` only.
- `src/farmbench/engine/ledger.ts#closePeriod` (ledger.ts:609–657): sets the flags at 637 and 652–656.
- `src/farmbench/tools/registry/finance-tax.ts#close_period` (finance-tax.ts:379–439): writes `period_closed:<year>` (391) and is the only reader (397, 451).
- Live-caller chain: `TOOL_REGISTRY` (`tools/registry.ts`:844) → `close_period` → `closePeriod` → `postLedgerEntry` sets seal; later any tool or Night pass → `postLedgerEntry` → seal dropped. Repo-wide grep for `period_closed` finds only finance-tax.ts:391 and 451.
- Committed artifact: `tests/unit/engine/period-close-watermark.test.ts`:24–44 asserts the later-tick posting is accepted; the header says "not a permanent lock".

**Impact.** A closed period is mutable at the next tick, including by Night settlement. An agent cannot rely on a close to freeze a year's books, and a replay/audit cannot tell from the ledger that a period had ever been closed. After the reopen, `get_balance_sheet` says `closed: true` (marker) while the dashboard says `closed: false` (watermark) and `postable: true` (F4).

**Fix.** In `postLedgerEntry` (ledger.ts:259), carry the seal forward (`closed`, `closedAtTick`) instead of dropping it, and add an explicit reopen transition (tool or typed helper) that clears it with a journal record. Better: replace the single watermark with a persisted `closedPeriods: { yearIndex, closedAtTick, trialBalanceHash }[]` and reject postings at or before the last closed tick of the current year unless a reopen is recorded. At minimum, read the `period_closed:<year>` marker from a ledger-owned helper so the tool's marker cannot be bypassed by a posting. Add an invariant in `assertLedger` (invariants.ts:1233) tying marker and watermark.

**Regression test.** Close at T, post at T+1, expect a rejection; reopen explicitly, post, expect success.

---

## F2 — High — Post-close posting is classified as a harness fault

**Statement.** The closed-period refusal is a plain `TypeError` (ledger.ts:165–167). The dispatcher's `classifyToolError` maps unexpected `TypeError`s from handlers to `HARNESS_ERROR` with `harness: true`, records a harness fault, and the provider day ends as `agent_failure/harness_error`, which excludes the attempt from ranking and requires a same-seed replacement. An agent that closes a period and then calls any posting tool in the same phase loses the attempt.

**Evidence.**

- `src/farmbench/engine/ledger.ts#postLedgerEntry`: `throw new TypeError(...)` at 165–167.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`: catch at 1555–1574; `pushHarnessError` at 1560.
- `src/farmbench/tools/tool-codes.ts#classifyToolError` (tool-codes.ts:1017–1031): the final branch returns `HARNESS_ERROR` for `TypeError`/`RangeError` escaping a handler.
- `src/farmbench/providers/session.ts`: `if (session.harnessErrors.length > 0) return result('agent_failure', 'harness_error')` at 1358–1359.
- `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (rankability.ts:71–85) and `requiresSameSeedReplacement` (92–97).
- `PERIOD_CLOSED` is already a registered tool result code (tool-codes.ts:558) but no tool returns it; only the notice at finance-tax.ts:424 uses the string.

**Impact.** A semantically retriable refusal ("the period is closed, do this next phase or reopen") becomes a run-invalidating fault. The agent sees a generic harness error, and the season report discards the attempt. It also makes the closed-period path untestable as a normal rejection. The hazard is order-sensitive: `file_tax_return` then `close_period` in one phase is safe (nothing is sealed until the close posts), but `close_period` followed by any posting tool in the same phase crashes, so the close is safe only as the last ledger action of a phase.

**Fix.** Throw a typed engine error from ledger.ts: `FarmBenchError` with code `PERIOD_CLOSED` for the closed check and a registered validation code for imbalance (or catch the ledger error in `invokeToolCore` before `classifyToolError` and remap). `toolStatusForCode` already yields `rejected` for a known non-harness code (registry-types.ts:434–451).

**Regression test.** Invoke `close_period` then a posting tool in the same phase through the dispatcher; expect `ok: false`, code `PERIOD_CLOSED`, status `rejected`, and no harness fault.

---

## F3 — High — Closing entries zero tax-measured income and year-to-date P&L

**Statement.** `closePeriod` closes income and expense balances by posting legs to the same income/expense accounts that operations use, with no marker distinguishing them. `taxYearIncomeCents` sums those accounts, so a close before `file_tax_return` reduces measured ordinary income to zero (floored at 0), and the Night audit compares the filed figure against the same zeroed measure. `buildFinancialReport` also includes closing legs, so year-to-date revenue/expense/net collapse to zero after a close.

**Evidence.**

- `src/farmbench/engine/ledger.ts#closePeriod`: closing legs at ledger.ts:617–635 (income debited, expense credited); no `onceKey`, no year tag, no posting kind.
- `src/farmbench/engine/tax.ts#taxYearIncomeCents` (tax.ts:130–146): sums `TAX_INCOME_ACCOUNTS` credits minus debits for postings in the current year window. `measuredTaxIncomeCents` (163–165) calls it; `stateDerivedTaxPosition` (400–417) uses it.
- `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` (finance-tax.ts:160–376): reads `stateDerivedTaxPosition(taxState)` at 232 and pays `position.taxDueCents` at 241.
- `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` (tax-audit-night.ts:19–72): measured income at 50, underreporting test at 70–72.
- `src/farmbench/engine/financial-report.ts#buildFinancialReport` (financial-report.ts:76) → `totalsForWindow` (151–218): includes every posting in the window, including closing legs.
- Tool consumers: `get_financial_report` (observe.ts:635–646), `get_cash_flow_statement` (finance-tax.ts:479–508), yesterday's day result (observe-alerts.ts:483–486), farm-plan comparison (farm-plan.ts:183).
- Live-caller chain: `close_period` → `closePeriod` → `postLedgerEntry` (income debited); `file_tax_return` → `stateDerivedTaxPosition` → `measuredTaxIncomeCents` → `taxYearIncomeCents` → zero.
- Because the measure is windowed by the current year start, a close early in year N also debits year N−1 income inside year N's window, understating year N by that carried amount.

**Impact.** A close is not a neutral bookkeeping event: it changes the tax bill and the reported P&L. An agent can close before filing to zero ordinary income, and the audit sees the same zero, so the underreporting check cannot fire. Even an agent that closes for orientation mid-year loses the year-to-date report. This is a score-integrity problem, not just a display bug.

**Fix.** Tag closing postings and exclude them from measurement: add a `kind: 'period_close'` (or `onceKey: period_close:<year>`) to `LedgerPosting` and skip it in `taxYearIncomeCents` (tax.ts:136 loop) and `totalsForWindow` (financial-report.ts:158 loop). Alternatively close through dedicated income-summary contra accounts not in `TAX_INCOME_ACCOUNTS` and not in `isIncludedAccount`. Independently, restrict `close_period` to the year-end window or refuse it while an unfiled return exists for the year.

**Regression test.** Record income, close, then assert `measuredTaxIncomeCents` and the year-to-date report are unchanged, and that `file_tax_return` computes the same tax due before and after the close.

---

## F4 — Medium — Three disagreeing "closed" authorities

**Statement.** The per-year marker in `programsState.applications`, the `ledger.closed`/`closedAtTick` watermark and the trial balance are independent records with no cross-check. After a post-close posting, `get_balance_sheet` can report `closed: true` and `postable: true` at once, while the dashboard reports `closed: false`. The invariant hub does not validate the close fields.

**Evidence.**

- Marker write: finance-tax.ts:391, 414. Watermark write: ledger.ts:637, 655. Watermark drop: ledger.ts:259–263.
- `get_balance_sheet` projection: finance-tax.ts:450–472 (`closed` from marker, `closedAtTick` from ledger, `postable` from ledger).
- Dashboard: `src/_elysia/app/src/sessions/observation.ts`:1778–1781; `src/_elysia/app/src/routes/runs.ts`:778–781.
- `assertLedger` (invariants.ts:1233–1271) checks balance, posting ids, sequence, cash and term loans only. `assertProgramsState` (invariants-extra.ts:1970–2023) checks marker uniqueness and a few prefixes, not `period_closed` against the ledger.
- Committed artifact: `period-close-watermark.test.ts`:53–79 asserts `closed: true, postable: false` only before any later posting.

**Impact.** No single source of truth: the agent (via `get_balance_sheet`), the operator dashboard and the marker disagree. A persisted-state corruption or a lost marker cannot be detected by the hub.

**Fix.** Make one projection authoritative (e.g. a `periodCloseStatus(state)` helper in ledger.ts) and use it in `get_balance_sheet`, the dashboard and the close tool. Add an invariant to `assertLedger` or `assertProgramsState`: every `period_closed:<year>` has a watermark at or after that year's start, the watermark is monotonic, and no year is marked closed while `postable` is true without an explicit reopen record.

---

## F5 — Medium — No ledger or close status in the agent's default view

**Statement.** `Observation` carries cash, finance counters, today's postings and notices, but no trial balance and no closed-period status. `get_credit_status` does not surface them either. The only agent path to period status is `get_balance_sheet`, and nothing in the observation points to it.

**Evidence.**

- `src/farmbench/engine/observe.ts#Observation` (observe.ts:2674–3446): money fields at 2680, 2791–2798, 2806–2818, 3434–3440. No `ledger`, `trialBalance`, `closed` or `postable`.
- `src/farmbench/engine/observe-views.ts`: postings projection at 5253–5270 (current day only).
- `src/farmbench/providers/prompt.ts`: postings sliced to 25 at 765–777.
- `src/farmbench/tools/registry/finance.ts#get_credit_status` (finance.ts:1262–1495): credit fields only.
- `trialBalanceCents` callers: finance-tax.ts:433 and 460 (stage 4).
- Operator dashboard shows the full desk view (`src/_elysia/app/src/sessions/observation.ts`:1755–1784).

**Impact.** An agent may never discover that a close happened or that a trial balance is available; the closed-period guarantee is invisible from the default context. This is a discoverability gap rather than a blocked action.

**Fix.** Add a compact `periodStatus` (and a trial-balance digest) to `Observation`, or extend `get_credit_status` with the same projection `get_balance_sheet` uses. Surface the latest `PERIOD_CLOSED` notice as structured status instead of relying on the 25-notice slice.

---

## F6 — Medium — No day guard and no reopen

**Statement.** `close_period` is available on any day in morning/afternoon/evening. An early call permanently records `period_closed:<year>`; the tool refuses every later close that year even after the ledger is reopened by new postings, and no reopen tool exists. The UI advertises one.

**Evidence.**

- `close_period` definition: finance-tax.ts:379–403 (`phase: 'M/A/E'` at 385; marker check at 397–403).
- No `reopen_period` tool: tool names containing "period"/"close"/"reopen" are `close_period` (finance-tax.ts:382), `reopen_negotiation` (leases.ts:682), `close_position` (markets.ts:1297), `close_program_documents` (programs.ts:1842).
- UI copy: `src/_astro/src/game/language.ts`:851 "The accounting period is closed. Reopen it before posting."
- Committed artifact: `period-close-watermark.test.ts`:64–67 asserts the second tool close is `ALREADY_CLOSED`.

**Impact.** An agent that closes for a trial balance early in the year can never close at year end, so the year's income/expense stays unclosed; the marker then misreports the year as closed. A close is a one-way trap.

**Fix.** Gate `close_period` to day ≥ 365 (or a year-end window), or add `reopen_period` that removes the marker and clears the watermark with a notice (and optionally a reversing posting). Update the UI copy to match.

---

## F7 — Low — Persisted close fields are not shape-validated

**Statement.** `parsePersistedState` checks that `state.ledger` is an object and `postings` is an array; it does not check `closed` or `closedAtTick`. The invariant hub does not check them either. `postLedgerEntry` compares `clock.ticks <= ledger.closedAtTick`, so a malformed watermark can either bypass the seal (e.g. a non-numeric value coerces to `NaN`, and the comparison is false) or brick the run (closed with no watermark rejects every posting).

**Evidence.**

- `src/farmbench/persistence/persisted-json.ts#parsePersistedState` (persisted-json.ts:113–114).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (ledger.ts:161–168).
- `src/farmbench/engine/state/invariants.ts#assertLedger` (invariants.ts:1233–1271): no close-field check.
- Chain: `parsePersistedState` narrows a saved state → `assertStateInvariants` → `assertLedger` accepts it → `postLedgerEntry` compares `clock.ticks` against the unvalidated watermark on the next posting.

**Impact.** Snapshot hashes catch tampering, but a legacy or programmatically built state with a bad watermark is accepted by the shape parser and the hub. Low because the writer always emits well-typed fields.

**Fix.** In `parsePersistedState`, require `closed` to be boolean when present and `closedAtTick` to be a non-negative safe integer; repeat the check in `assertLedger` and add the consistency rule from F4.

---

## F8 — Low — `closePeriod` can move the watermark without a posting

**Statement.** When there are no income/expense balances, `closePeriod` returns the ledger with `closed: true` and a new `closedAtTick` without posting anything. Through the tool this happens on any zero-P&L day, so the ledger's close state changes with no journal evidence.

**Evidence.**

- `src/farmbench/engine/ledger.ts#closePeriod` (ledger.ts:636–638).
- Tool path: finance-tax.ts:404–408 → close → marker/notice (414–427).
- Committed artifact: `period-close-watermark.test.ts`:46–50 (second close moves the watermark to 44).

**Impact.** The close record is not auditable from the journal; a watermark move cannot be replayed or reconciled from postings.

**Fix.** Record the close as an explicit typed record (or a zero-sum memo posting) rather than only a watermark field, or do not advance the watermark when nothing posted. Combined with F1's `closedPeriods` list, each close would carry a journal anchor.

---

## F9 — Low — Two published ledger helpers have no caller

**Statement.** `postCappedLiabilityOnce` and `isRepairSettled` are exported from ledger.ts (not through the public barrels) and have no caller anywhere in `src/` or `tests/`. `postCappedLiabilityOnce` is named in the design docs as the once-only mechanism for capped liabilities, but the live callers use `postOnceKeyedLedgerEntry` directly.

**Evidence.**

- `src/farmbench/engine/ledger.ts#postCappedLiabilityOnce` (ledger.ts:329–365); `#isRepairSettled` (ledger.ts:314–320).
- Repo-wide grep for either symbol finds only the definitions.
- Documentation reference: `lat.md/finance.md` (finance.md:93) names `postCappedLiabilityOnce`.
- Live alternative: `postOnceKeyedLedgerEntry` (ledger.ts:283) is used by e.g. `src/farmbench/tools/registry/machinery-repair.ts`:415 and `src/farmbench/engine/finance/transfers-night.ts`:116.

**Impact.** Dead public surface; the docs describe a mechanism no live path uses, so a reader may believe capped liabilities settle through it when they do not. No runtime effect.

**Fix.** Delete both helpers (and the finance.md reference) or wire them into the capped-liability and repair settlements they were meant to serve; do not leave a documented helper uncalled.

---

## Appendix — guarantees that hold

- **Double-entry balance on every accepted posting.** `postLedgerEntry` validates entries and debits = credits before building state (ledger.ts:175–191) and re-checks the result (264). No module outside ledger.ts mutates account rows or appends postings.
- **Journal/account reconciliation.** `assertLedgerBalanced` recomputes every account row from the journal and rejects unmatched rows, unregistered accounts and duplicate once keys (ledger.ts:438–514).
- **Live invariant coverage.** The hub is reached from the tick pipeline (tick.ts:117), every mutating tool result (dispatcher.ts:1620), snapshot reads and run restore.
- **Cash reconciliation.** Ledger cash equals `finance.cashCents` in the summary tier every tick (invariants.ts:247) and in the hub (1235).
- **Close arithmetic.** The closing entry is balanced, clears income/expense, moves the net to retained earnings, and leaves cash unchanged (property test `tests/property/engine/ledger.test.ts`:100–140).
- **Same-tick seal.** Postings at or before the closing tick are rejected before the once-key short-circuit (ledger.ts:157–174; unit test 57–66).
- **One close per year via the tool.** The marker check returns `ALREADY_CLOSED` (finance-tax.ts:397–403).
