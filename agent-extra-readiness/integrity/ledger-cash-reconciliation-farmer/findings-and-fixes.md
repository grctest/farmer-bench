# Findings and fixes — ledger-cash reconciliation

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/engine probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under `evidence/`.

---

## F1 — Critical: cash-equality invariant runs only at Night close, never at posting time

**File/symbol:** `src/farmbench/engine/facade.ts#endPhase:232-288` — lines 266-268 set `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')`, and `:286` passes it to `runTick`. `src/farmbench/engine/tick.ts#runTick:72-98` line 94 runs `assertStateInvariants` only when `options.validate` is true. The cash equality itself is `src/farmbench/engine/state/invariants.ts#assertLedger:699`.

**Live-caller chain:** `runner/dispatcher.ts#invokeToolCore:881` → tool handler → `postLedgerEntry` → state mutation; **no `assertStateInvariants` call anywhere in `dispatcher.ts`** (grep). `facade.ts#endPhase:266-286` → `tick.ts#runTick:94-96`. Default settings: `settings.ts:159` (`FARMBENCH_VALIDATE` unset → `validateAlways:false`), so `validate=false` for morning/afternoon/evening. Documented rationale at `facade.ts:228-230` (performance).

**`--seed 1` probe (`evidence/hub-timing-seed1.json`):** a +1 cent desync on `finance.cashCents` → direct `assertStateInvariants` throws `ledger cash must equal the finance cash balance`; but `endPhase(morning)` → `accepted; stillDesynced=true`, `get_observation` on the desynced state → `ok:true`, and only `endPhase(night)` → throws.

**Impact:** "ledger cash always equals `finance.cashCents` after any posting" is not enforced. A mid-day desync survives for a full day and is visible to the agent until Night close. Contradicts `lat.md/invariants.md:5` ("fail fast") and `lat.md/simulation.md#Farm state and invariants:29` ("every tick").

**Fix:** (1) stop overriding `runTick`'s `validate` on interactive phases in `endPhase` (or run the cheap ledger/cash subset every tick); (2) add `assertLedgerCashReconciled(state)` to `invokeToolCore` after successful mutating tool calls; (3) keep the full O(state) `assertStateInvariants` at Night close; (4) correct `lat.md/invariants.md` / `lat.md/simulation.md` to the real cadence.

---

## F2 — High: `assertLedgerBalanced` does not check cash-vs-finance equality; docs overclaim it

**File/symbol:** `src/farmbench/engine/ledger.ts#assertLedgerBalanced:204-234` checks only global debit=credit and per-posting balance. The cash equality is a separate line in the hub: `src/farmbench/engine/state/invariants.ts#assertLedger:699`.

**Live-caller chain:** `assertLedgerBalanced` has exactly one production caller, `invariants.ts:698` (grep: definition, one call, two public re-exports in `public/engine.ts:301`, `public/engine-finance.ts:143`). `lat.md/finance.md#Ledger:11` claims it "guards every state check".

**`--seed 1` probe (`hub-timing-seed1.json`):** on the desynced state, `assertLedgerBalancedOnDesyncedLedger.result: "pass"` while `assertStateInvariants` throws. The helper cannot detect the exact failure this audit is about.

**Impact:** an agent (or developer) calling the publicly exported `assertLedgerBalanced` gets a false sense of reconciliation; the guarantee lives only in the hub wrapper, whose cadence is F1.

**Fix:** fold the cash equality into a correctly named `assertLedgerCashMatchesFinance(ledger, cashCents)` used by the hub and the new dispatcher guard, or change `assertLedgerBalanced`'s signature to accept the finance cash value; update `lat.md/finance.md#Ledger` to attribute cash equality to the hub.

---

## F3 — High: reconciliation is not observable through tools or observation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` / `Observation:444` expose `cashCents` (`:450`) and `finance.cashCents` (`:494-504`) only; `activity.postings` (`:601-606`) is current-day-only (filter `:1040-1048`). `src/farmbench/tools/registry/observe.ts#get_finance:502-508` returns `state.finance`; `get_financial_report:513-520` returns P&L.

**Live-caller chain:** `invokeTool('get_observation')` → `buildObservation` → `state.finance.cashCents`; `invokeTool('get_finance')` → `state.finance`. Neither calls `src/farmbench/engine/ledger.ts#accountBalanceCents:184`. `project_cash_flow` (`finance.ts:885-931`) returns net cash flow, not the ending `cash` balance.

**`--seed 1` probe (`orientation-seed1.json`):** `observationMentionsLedgerCashKey:false`, `financeDataKeys` contains no ledger-cash key, `authoritativeLedgerCashCents:10000000` computed only by direct engine call. `financeEqualsLedger:true` is an assumption the agent cannot verify.

**Impact:** the agent sees only the mirrored `finance.cashCents`, so it cannot check "ledger cash equals finance cash" after a posting — the core lens is not agent-observable.

**Fix:** add `ledgerCashCents` and `cashReconciled` to `Observation` and to `get_finance`; add a read-only `get_ledger_balances` tool built on `trialBalanceCents` (`ledger.ts:251`).

---

## F4 — High: invariant enforcement is inconsistent — `applyEffects` postings checked, direct-post handlers not

**File/symbol:** `src/farmbench/engine/effects.ts#applyEffects:104-115` calls `assertStateInvariants` at `:113`; its `post` case sets `cashCents = accountBalanceCents(...)` at `:136`. Contrast `src/farmbench/tools/registry/machinery-logistics.ts:247-280` (refuel) and `:486-506` (fuel order), which call `postLedgerEntry` directly and set `cashCents = state.finance.cashCents - costCents` (`:277`, `:505`) with no check; and `src/farmbench/tools/registry/finance.ts:2003-2015` (ancillary income), direct post + manual mirror.

**Live-caller chain:** `borrow_operating_line` (`finance.ts#borrowOperatingLine:30`, `applyEffects` at `:47`) → checked. `refuel`/`order_fuel` handlers → `postLedgerEntry` → no check; dispatcher `invokeToolCore:881` has none.

**`--seed 1` probe (`posting-seed1.json`):** all four `applyEffects` postings reconciled (`reconciled:true` at every step). `hub-timing-seed1.json` shows a tool call on a desynced state is not validated.

**Impact:** correctness depends on each handler author remembering to mirror cash exactly; there is no single choke point that enforces the equality for all postings.

**Fix:** route all finance postings through one `postAndSync` helper built on `applyEffects`, and add the F1 dispatcher guard so direct-post paths are checked too.

---

## F5 — Medium: deferred pay and term-loan settlement are day-close-only; no general term-loan tool

**File/symbol:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts:481-502` gates deferred-payment collection on `postingClock.phase === 'evening'`; delivery is gated on `deliverySlot === postingClock.phase` (`:655-662`); deferred pay posts to `receivables` (`:798`, `:520-537`). `src/farmbench/engine/finance-system.ts#createFinanceSystem:85-87` runs loan interest/sweeps only at night (`:117-118`).

**Live-caller chain:** `market-system.ts:184` calls `settleDueForwardContracts` each phase; `lending-night.ts#interestAccrualNight:55-84` via `finance-system.ts:117`. Tool list (`tools/registry/finance.ts`) exposes `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `refinance_loan` — no direct `issue_term_loan`; `issueTermLoan` (`finance.ts:163`) is reachable only via `request_emergency_micro` (`finance.ts:236`) or machinery financing (`machinery.ts:338`).

**`--seed 1` probe (`receivable-seed1.json`):** sign left cash at `10000000`; delivery posted `46000c` to `receivables` with cash unchanged; collection only under an evening clock moved cash to `10046000` and cleared the receivable.

**Impact:** consistent with the suspected seam — the receivable sits off-cash all day and is invisible to `get_finance`; the term-loan action the persona wants is not generally exposed.

**Fix:** add `receivablesCents`/`pendingReceivablesCents` to `Observation`, expose `issue_term_loan` (or document the machinery path), and run the cash guard at each phase boundary.

---

## F6 — Medium: documented reconciliation helpers `closePeriod`, `trialBalanceCents`, `syncDebt` are dead

**File/symbol:** `src/farmbench/engine/ledger.ts#closePeriod:329`, `#trialBalanceCents:251`, `src/farmbench/engine/finance.ts#syncDebt:71`.

**Live-caller chain:** none — grep across `src/` finds zero non-definition references (not even public barrels or `api-manifest.json`). Yet `lat.md/finance.md#Ledger:11` says "closePeriod plus trialBalanceCents verify a closed period" and `lat.md/finance.md#Credit and debt:23` says `syncDebt` "reconciles balances".

**Impact:** the period-close/verification seam described in the docs does not exist at runtime; an agent has nothing to call for those guarantees.

**Fix:** wire `closePeriod`/`trialBalanceCents` into Night close and a `get_ledger_balances` tool, and either call `syncDebt` from `borrowOperatingLine`/`repayOperatingLine` or delete it and update `lat.md/finance.md`.

---

## F7 — Low: two published credit helpers have no production caller (adjacent)

**File/symbol:** `src/farmbench/engine/credit.ts#ratingFromSignals:311`, `#creditProductAvailable:485`.

**Live-caller chain:** only re-exports in `public/engine-finance.ts:63`/`:56` and `public/engine.ts:737`/`:426`; no internal production call. Contrast `creditDecision` (`tools/registry/finance-credit.ts:73,209`) which is live. Relevant to the lens because `creditProductAvailable` encodes term-loan eligibility.

**Fix:** call these from `creditDecision`/`request_credit`, or remove them from the public barrels and `lat.md/finance.md#Credit and debt`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Cash-equality check is Night-close-only; `endPhase(morning)` accepts a desynced state, dispatcher never checks |
| F2 | High | `assertLedgerBalanced` passes on a desynced ledger; cash equality lives only in the hub |
| F3 | High | No tool/observation exposes authoritative ledger cash; agent sees only the mirror |
| F4 | High | `applyEffects` postings checked, direct-post handlers not — no single enforcement choke point |
| F5 | Medium | Deferred pay settles only in evening; term loans Night-only and no general term-loan tool |
| F6 | Medium | `closePeriod`, `trialBalanceCents`, `syncDebt` documented but uncalled and unexported |
| F7 | Low | `ratingFromSignals`, `creditProductAvailable` published with no production caller |
