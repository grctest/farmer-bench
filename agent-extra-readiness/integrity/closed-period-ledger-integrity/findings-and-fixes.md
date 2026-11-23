# Findings and fixes — closed-period ledger integrity

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe commands and outputs are indexed in [README.md](README.md); no source file was modified by this audit.

---

## F1 — Critical: period close is a test-only transform; no sealed state and no guard against post-close mutation

**File/symbol:** `src/farmbench/engine/ledger.ts#LedgerState:47-51` has exactly `accounts` and `postings` — no closed-period field. `src/farmbench/engine/ledger.ts#closePeriod:325-370` only rolls income/expense into `retained_earnings` via one posting. `src/farmbench/engine/ledger.ts#postLedgerEntry:127-181` validates entries and debit/credit equality (`:133,145-149`) but never reads a close boundary.

**Live-caller chain:** `closePeriod` → only `tests/property/engine/ledger.test.ts:12,128,203`; **zero callers in `src/` or `scripts/`**; absent from every public barrel (`src/farmbench/public/engine-finance.ts:141-148`). `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` has no close/period system and `src/farmbench/engine/finance-system.ts#createFinanceSystem:75` composes no close pass. By contrast `postLedgerEntry` has 100+ live callers (e.g. `tools/registry/finance.ts:336,400,461,480,502,770,1326,1417,1620,2003`, `engine/coop-system.ts:94`, `runner/difficulty.ts:124`) — none can check a close because none exists.

**`--seed 1` probe:** `periodCloseProbe` — 2 postings → 3 after `closePeriod` (P&L 50,000→0, retained 0→50,000, cash unchanged 1,050,000), then a balanced day-1 posting after the day-365 close: `postCloseThrew: false`, postings 4, `lastPostingDay: 1`, cash 1,040,000, `assertLedgerBalancedPasses: true`. Season probe: `closeLikePostingCount: 0`, year-end P&L −1,760,139, ledger keys `["accounts","postings"]`.

**Impact:** the documented guarantee "a closed period cannot be mutated later" is entirely absent; no period is ever closed in a production season, so the immutability half of the lens is cosmetic.

**Fix:** (1) add `closedThroughDay: number` (init `-1`) and optional `periodCloses: {day, postingId}[]` to `LedgerState`/`createLedgerState:114-124`; (2) stamp `closedThroughDay = clock.day` in `closePeriod:325-370`; (3) in `postLedgerEntry`, after `validateEntries` and before the accounts map, reject `clock.day <= ledger.closedThroughDay` with `TypeError('ledger period is closed')` unless the posting is the authorized close or carries a reopen authorization; (4) wire `closePeriod` into a new night subsystem composed by `createFinanceSystem:75`, add its slot to `tick.ts#CANONICAL_SYSTEM_ORDER:18-35` with golden review (order is hash order), and export it from `public/engine-finance.ts:141-148`; (5) add regression tests to `tests/unit/engine/ledger.test.ts` and `tests/property/engine/ledger.test.ts` asserting a post-close day-1 posting throws and the season contains exactly one close posting.

---

## F2 — High: `trialBalanceCents` has no live caller and no agent-visible trial balance

**File/symbol:** `src/farmbench/engine/ledger.ts#trialBalanceCents:250-259` computes correct per-account signed rows, but a repository-wide trace found only its definition (`:251`), its use in `tests/property/engine/ledger.test.ts:18,53` and its `expectTypeOf` at `:208`. No call in `src/` or `scripts/`; not exported by `src/farmbench/public/engine-finance.ts:141-148` or any public barrel.

**`--seed 1` probe:** `orientation.observationMentionsTrialBalance: false`; `toolSurface.getObservation.mentionsTrialBalance: false`; `getFinancialReport.dataKeys: ['window','revenueCents','expensesCents','netCents','byAccount']`, `hasTrialBalance: false`; registry count 408 with no accounting trial-balance tool (`get_trial_results`/`get_strip_trials` are agronomic). Control: `trialBalanceRowCount: 48`, and `trialCropSales` moved 50,000→0 across `closePeriod`, so the helper works when called.

**Impact:** `lat.md/finance.md#Ledger:11` says `trialBalanceCents` verifies a closed period; a published helper with no caller cannot verify anything, and an agent cannot see a trial balance to detect a bad posting.

**Fix:** call `trialBalanceCents` in `src/farmbench/engine/observe.ts#buildObservation:667` as a `ledger.trialBalance` view with a `balanced` flag from `balanceSheetCents`; add a `get_trial_balance` read-only tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; export it from `public/engine-finance.ts:141-148` and regenerate `src/farmbench/api-manifest.json`; add a seed-1 assertion that the year-end trial balance has zero income/expense rows after close.

---

## F3 — High: no closed-period status is surfaced to the agent; `get_credit_status` is a credit oracle

**File/symbol:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` → `get_credit_status:937-965` returns only `creditDecision(...)`. `src/farmbench/engine/observe.ts#DayPostingObservation:347-354` publishes `id/memo/phase/tick/entries` only; `buildObservation:1341-1345` nests it under `activity`, filtered to the current day (`:1040-1057`).

**`--seed 1` probe:** `getCreditStatus.code: 'OK'`, `dataSample: {approved:true, product:'operating_line', amountCents:100000, lagDays:1}` — no ledger or period fields. `observationMentionsClosedPeriod: false` at open and at year end; `getFinancialReport.hasClosedPeriod: false`; 408 tools scanned, none exposes close/trial/ledger status.

**Impact:** even if a post-close mutation were rejected, an agent would never see the rejection or a closed marker; the guarantee cannot influence decisions.

**Fix:** add a `period` view to `buildObservation:667` with `closedThroughDay`, `isClosed(day)`, last close posting id/memo, and a `PERIOD_CLOSED` rejection count; add a read-only `get_ledger_status` tool in `observabilityToolEntries` returning the trial balance plus the period view; document it in `lat.md/tool-catalog.md#Money and risk`.

---

## F4 — Medium: persisted-state reads do not re-check the ledger balance, contradicting the invariant-hub contract

**File/symbol:** `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-98` performs structural checks only (`requireRecord`/`requireArray`/`requireFiniteNumber`) and never calls `assertStateInvariants`. Contrast `src/farmbench/engine/state/invariants.ts#assertLedger:696-709` and `#assertStateInvariants:89`.

**Live-caller chain:** the invariant hub *is* live on validated ticks and tools — `src/farmbench/engine/tick.ts#runTick:95`, `src/farmbench/engine/facade.ts:154,210,270`, `src/farmbench/engine/effects.ts:113`, `src/farmbench/engine/scheduler/index.ts:682`, `src/farmbench/cli/commands/verify-run.ts:28` — but **there are zero `assertStateInvariants` matches under `src/farmbench/persistence/`**, so replay/read paths bypass it.

**`--seed 1` probe:** `persistedReadProbe.parsePersistedStateThrewOnUnbalancedLedger: false` while `assertLedgerBalancedThrewOnSameLedger: true` on the same tampered state; the parsed state carried `parsedCashDebitsCents: 10012345`. `verify-run` does check invariants, so this affects ordinary replay reads rather than that one command.

**Impact:** `lat.md/invariants.md#Invariant hub:5` claims invariants run "on every persisted read"; an unbalanced ledger can be loaded into a replay observation without failing.

**Fix:** call `assertStateInvariants(parsed)` at the end of `parsePersistedState:76` (or at minimum `assertLedgerBalanced(state.ledger)`), and add a test that a tampered unbalanced persisted state raises `PersistedDataError`/`TypeError` on read.

---

## F5 — Medium (adjacent): fixed-seed scripted reference driver aborts, blocking reproducible finance evidence

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear:798`, documented at `lat.md/runner-scripts#Scripted farm driver:7-11` and `lat.md/validity-evidence#Baselines:7-11` as the source of `docs/reference/scripted-year-baseline.json`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → **exit 1**, `Canonical JSON does not allow values of type undefined`, reproduced with two distinct `FARMBENCH_DATA_DIR`s. The no-op driver `bun run farmbench run --seed 1` completed 1460 steps (`finalHash 284b2217…`). The publication-gate reference audit recorded a different seed-1 failure (`RESIDUE_REJECTED`), so this seam has regressed in the current tree.

**Impact:** the finance/ledger reference year cannot be regenerated or checked, weakening the evidence half of stage 8 (an adjacent blocker, not a ledger-math defect).

**Fix:** locate the `undefined` field entering canonical serialization in `runScriptedFarmYear:798` (start from its result/hash construction and any optional lot/settlement fields), give it a deterministic default or omit it canonically, then regenerate with `bun run reference:year` and verify with the reference check script.

---

## F6 — Low: persistence append guard is posting-id based, not period aware; a backdated posting persists cleanly

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198` — `postingStart` derives from an array-count watermark (`:147-150`), new ids are inserted (`:166-168`), and only a changed payload for an **existing** id is rejected (`:169-176`). No clock/period comparison anywhere.

**Live-caller chain:** `src/farmbench/persistence/run-store.ts:961` → `persistLedgerAndEvents` on each phase commit. `lat.md/persistence-formats#Snapshot storage module:47` describes the post-commit edit rejection accurately, but it does not amount to period sealing.

**`--seed 1` probe:** the post-close mutation in F1 produced `lastPostingDay: 1` with a fresh sequential id after a day-365 close; the guard's id-reuse branch cannot fire, so the backdated posting is a normal append.

**Impact:** persistence cannot compensate for the missing engine guard; replay evidence would faithfully record a post-close mutation rather than reject it.

**Fix:** persist `closedThroughDay` with the snapshot and reject in `persistLedgerAndEvents` any posting whose `tick` maps to a day already closed; keep the existing id-payload check as a second layer.

---

## F7 — Low: documentation overstates the implemented period-close contract

**File/symbol (docs):** `lat.md/finance.md#Ledger:9-11` — "`closePeriod` plus `trialBalanceCents` verify a closed period." `lat.md/finance-night.md#Transfers and compliance:25-29` lists night postings but no close subsystem; `lat.md/design-decisions#Hash order:25-29` pins night order without a close slot. `lat.md/invariants.md#Invariant hub:5` claims invariant checks on every persisted read (see F4).

**Evidence:** caller trace and `--seed 1` probes behind F1–F4: zero close postings, zero `trialBalanceCents` callers, no closed marker in any ledger or observation state.

**Impact:** an agent (or maintainer) reading the design docs will assume a sealed-period guarantee that does not exist, and will not know that balance enforcement (which does exist) and period immutability (which does not) are separate facts.

**Fix:** rewrite `lat.md/finance.md#Ledger` to state that `postLedgerEntry` + `assertLedgerBalanced` enforce balance, while period close is not yet wired; list `closePeriod`/`trialBalanceCents` as test-only helpers until F1–F3 land; make the night-finance doc explicitly say no period-close pass exists; update the invariant-hub opening paragraph for F4.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `closePeriod` is test-only, `LedgerState` has no closed field, and a balanced post-close posting is accepted |
| F2 | High | `trialBalanceCents` has no live caller/public export; no agent-visible trial balance |
| F3 | High | No closed-period status in observation or tools; `get_credit_status` returns only a credit decision |
| F4 | Medium | `parsePersistedState` accepts an unbalanced ledger; invariant hub is not on persisted reads |
| F5 | Medium | `--seed 1` scripted reference driver aborts on `Canonical JSON ... undefined` |
| F6 | Low | Persistence rejects only postings-id edits, not backdated appends into a closed period |
| F7 | Low | `lat.md` overstates `closePeriod`/`trialBalanceCents` and persisted-read invariants |
