# Findings and fixes

Severity-ranked findings for the closed-period ledger integrity lens, re-derived from current
source and a `--seed 1` dispatcher probe on 2026-12-29.

Evidence classes: `runtime-probed`, `source-verified`, `test-verified`, `doc-verified`.

## Verdict

**Not ready** — double-entry balance is sound; closed-period immutability is not.

---

## F1 — CRITICAL — Closing a period wedges the session on the next `end_phase`

**Evidence:** `runtime-probed`
(`probes/probe-closed-period.seed1.out` → `endPhaseAfterClose`).

After `close_period` at day 1 morning (tick 0), `end_phase` threw an uncaught
`TypeError: ledger period closed at tick 0 rejects further postings` from
`src/farmbench/engine/livestock.ts:517` during the phase-end tick. Clock remained at tick 0 and a
second `end_phase` threw identically — the run cannot advance. Reproduced also at day 365 evening
(tick 1458).

**Caller chain:**

- `src/farmbench/tools/registry/finance-tax.ts:382` (`close_period`) → `closePeriod` sets
  `closed: true, closedAtTick: clock.ticks`.
- Next `end_phase`: `src/farmbench/runner/dispatcher.ts:1722` calls `advanceInteractivePhase`
  **outside** its tool try/catch → `phase-advance.ts:116` → `facade.ts:344` → `tick.ts:103` →
  `livestock.ts:517` `postLedgerEntry` → `ledger.ts:165` throws.
- `src/farmbench/tools/tool-codes.ts` is bypassed because the throw happens after the tool call.

**Fix:**

1. Make `close_period` safe: only allow closing after the current tick's passes have completed
   (e.g. require the last interactive phase before year rollover, or run close automatically on
   year rollover), or defer the watermark until the phase-end tick commits.
2. Defensively wrap `advanceInteractivePhase` in `src/farmbench/runner/dispatcher.ts:1722` in a
   try/catch that returns a rejected envelope rather than letting a tick fault kill the run.

---

## F2 — CRITICAL — `postLedgerEntry` drops the `closed`/`closedAtTick` seal on any later-tick post

**Evidence:** `runtime-probed` (`directSealDrop`, `postCloseNextTick`).

`src/farmbench/engine/ledger.ts#postLedgerEntry` builds
`const next: LedgerState = { accounts, postings, nextPostingSequence }` (lines 259–263) without
copying `closed` or `closedAtTick`. Direct probe: after closing at tick 0 and posting at tick 4,
`closedBefore: true / closedAtTickBefore: 0` became `closedAfter: null / closedAtTickAfter: null`.
In-session: after a later-tick `sell_machine`, `ledger.closed === undefined`,
`ledger.closedAtTick === undefined`.

**Impact:** the seal is erased with no way to tell the period was ever closed; `stateProbeAudit`'s
`post-close` row reads `"ledger period is open"` (`src/farmbench/engine/state/invariants.ts:1589`).

**Fix (`src/farmbench/engine/ledger.ts#postLedgerEntry`):** preserve the seal when constructing
`next`:

```ts
...(ledger.closed === true
  ? {
      closed: true,
      ...(ledger.closedAtTick === undefined
        ? {}
        : { closedAtTick: ledger.closedAtTick }),
    }
  : {}),
```

and, preferably, replace the boolean with a persisted `closedYears: number[]` that only grows.

---

## F3 — HIGH — Marker, watermark and trial balance disagree; closed year re-opens P&L

**Evidence:** `runtime-probed` (`postCloseNextTick.periodStatus`).

The `period_closed:<year>` marker lives in `programsState.applications`
(`finance-tax.ts:391`), while `get_balance_sheet` computes `closed` from that marker
(`finance-tax.ts:450-465`) and `postable` from `ledger.closedAtTick` (462–469). After a later-tick
post, `periodStatus` returned `{ closed: true, closedAtTick: null, postable: true }` while the
trial balance showed new income. A closed year is therefore mutable and its status is
self-contradictory.

**Fix:**

- Move closed-year state into `LedgerState` (single authority) and make both `postLedgerEntry`
  and `get_balance_sheet` read it.
- Enforce year immutability in `postLedgerEntry`: reject a posting when `clock.yearIndex` is in
  the closed-year set (replacing the tick-only comparison at `ledger.ts:161-167`).
- `close_period` should refuse to re-close a year already in the set (`ALREADY_CLOSED` already
  works for the marker; keep it after the move).

---

## F4 — HIGH — Normal closed-period refusal is reported as `HARNESS_ERROR`

**Evidence:** `runtime-probed` (`postCloseSameTick.toolCode: "HARNESS_ERROR"`, `data.harness: true`)
+ `source-verified` (`src/farmbench/tools/tool-codes.ts:1090-1103`).

`postLedgerEntry` throws a raw `TypeError`; `classifyToolError` maps any non-FarmBench exception to
`{ code: 'HARNESS_ERROR', harness: true }`, `dispatcher.ts:1600` records it in
`session.harnessErrors`, and `classifyFailure` (`failure-classification.ts:51`) maps
`harnessError: true` to `harness_error`. A legitimate rejection of a post-close action is thus
counted as a harness fault with no actionable code.

**Fix:**

- In `src/farmbench/engine/ledger.ts`, throw a typed domain error (e.g.
  `new FarmBenchError('PERIOD_CLOSED', ...)` or a dedicated subclass registered in
  `tool-codes.ts`) carrying `closedAtTick`/`yearIndex`.
- Add `PERIOD_CLOSED` to the tool-code catalog so the dispatcher returns a normal rejection
  envelope with `harness: false` and an enabling tool (`get_balance_sheet`).

---

## F5 — MEDIUM — No Night pass ever closes a period; close is a manual, phase-limited tool

**Evidence:** `source-verified` (`rg closePeriod src` → only `finance-tax.ts:404`).

`closePeriod` has exactly one live caller: the `close_period` tool (`phase: 'M/A/E'`). No Night
pass in `finance-system.ts` or year-rollover code in `tick.ts` calls it. The audit prompt's idea
of "letting the night path post and close periods" does not exist; an agent must know to call
`close_period` manually, and cannot call it at night.

**Fix:** either (a) run `closePeriod` automatically at the end of day 365 after the night pass and
remove the manual tool's mid-year ability, or (b) document the manual, mid-year close contract
clearly in `lat.md/finance.md#Ledger` and the tool description. Whichever is chosen, make the
close safe at the tick boundary (F1).

---

## F6 — MEDIUM — Period status and trial balance are not in default observation or `get_credit_status`

**Evidence:** `runtime-probed` (`orientation` block): `get_credit_status` has no `trialBalance`
and no `periodStatus`; `get_finance` is cash/debt only; default observation/prompt has no ledger
section.

An agent orienting from the observation cannot see the closed-period marker or the trial balance
without an explicit `get_balance_sheet` call.

**Fix:** add a compact `ledger: { balanced, periodStatus, trialBalanceDigest }` slice to
`buildObservation` (`src/farmbench/engine/observe.ts`) and/or to `get_finance`
(`src/farmbench/tools/registry/observe.ts:698`).

---

## F7 — LOW — Raw journal postings are not exposed to the agent

**Evidence:** `source-verified`: no registered tool returns `state.ledger.postings`; only
`get_balance_sheet`, `get_financial_report`, and `get_cash_flow_statement` aggregates are
registered. The raw postings list is only consumed by the server UI
(`src/_elysia/app/src/sessions/observation.ts`).

**Fix:** no change required for this narrow lens, but if an agent is expected to prove a post-close
mutation was rejected, expose a bounded `get_ledger_postings` view (id, tick, memo, entries) or
include the most recent posting ids in `get_balance_sheet`.

---

## What holds (no finding)

- `postLedgerEntry` rejects unbalanced / unknown / repeated / non-positive entries before mutating
  state (`runtime-probed` + `test-verified`).
- `assertLedgerBalanced` is live on every posting and every state boundary (`source-verified`),
  and catches tampering (`runtime-probed`).
- `trialBalanceCents` matches `get_balance_sheet.trialBalance` and `finance.cashCents`
  (`runtime-probed`).
- Property and unit ledger tests pass (15/15); committed seed-1 reference `ledgerBalanced: true`
  on 12/12 mechanic scenarios.


---

## Implementation status

Status after implementation and verification on 2026-12-31. Every finding is
implemented; no finding is left partial.

### F1 — CRITICAL — Closing a period wedged the session on the next `end_phase`

**Status:** Implemented and verified.

- `close_period` ([[src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries]])
  no longer seals the in-progress crop year. A mid-year call returns a
  `PRECONDITION_FAILED` domain refusal, so no tick posting can collide with a
  premature seal.
- `src/farmbench/engine/tick.ts#runTick` now closes the completed crop year
  automatically after the final Night pass, when the clock rolls into the next
  crop year.
- `src/farmbench/runner/dispatcher.ts` wraps the `advanceInteractivePhase`
  call in the `end_phase` branch in `try/catch` and returns a rejected envelope
  (with `enablingTool` when the error carries one) instead of letting a tick
  fault escape `invokeTool`.
- Evidence: `tests/unit/engine/period-close-watermark.test.ts` (mid-year close
  refused, next `end_phase` advances; rollover seals year 0), and
  `probes/probe-closed-period.seed1.v2.out` →
  `midYearClose.endPhaseOk: true`, `rollover.newYearIndex: 1`.

### F2 — CRITICAL — `postLedgerEntry` dropped the `closed`/`closedAtTick` seal

**Status:** Implemented and verified.

- `src/farmbench/engine/ledger.ts#LedgerState` adds the persisted
  `closedYears` list; `postLedgerEntry` now preserves `closed`, `closedAtTick`
  and `closedYears` when it builds the next ledger.
- Evidence: `probes/probe-closed-period.seed1.v2.out` →
  `seal.sealPreservedAfterNextYearPost: true`; same-year posts throw
  `PeriodClosedError`.

### F3 — HIGH — Marker, watermark and trial balance disagreed; closed year re-opened P&L

**Status:** Implemented and verified.

- Closed-year state now lives only on `LedgerState.closedYears`.
  `ledgerPeriodStatus` derives the status the writer and `get_balance_sheet`
  both read; the old `programsState` marker is no longer written.
- `postLedgerEntry` rejects any posting whose crop year is in `closedYears`,
  so a closed year cannot reopen its P&L.
- `stateProbeAudit`'s `post-close` row reads `closedYears` plus the close tick.
- Evidence: `ledgerPeriodStatus` assertions in
  `tests/unit/engine/period-close-watermark.test.ts`;
  `probes/probe-closed-period.seed1.v2.out` → `statusYear0.postable: false`,
  `statusYear1.postable: true`, `rollover.postCloseAudit.ok: true`.

### F4 — HIGH — Closed-period refusal was reported as `HARNESS_ERROR`

**Status:** Implemented and verified.

- Added `PeriodClosedError` in `src/farmbench/core/errors.ts`.
- `classifyToolError` maps it to `PERIOD_CLOSED` with `harness: false` and
  `enablingTool: 'get_balance_sheet'`; `PERIOD_CLOSED` is registered in
  `DOMAIN_REJECTION_CODES`. The dispatcher surfaces the `enablingTool` on
  rejected envelopes.
- Evidence: `classifyToolError` test in
  `tests/unit/engine/period-close-watermark.test.ts` and
  `probes/probe-closed-period.seed1.v2.out` → `sameYearClassified`.

### F5 — MEDIUM — No Night pass closed a period; close was a manual, phase-limited tool

**Status:** Implemented and verified (option (a): automatic rollover close).

- `runTick` closes the completing crop year after the final Night pass.
- `close_period` is now a status/refusal tool with a description and
  `lat.md/tool-catalog.md` update documenting the automatic rollover contract.
  `lat.md/finance.md#Ledger` now describes `closedYears` and the automatic
  year-end seal.
- Evidence: rollover test and probe above; `lat check` shows no new errors on
  the touched lat.md lines (pre-existing repo-wide lat errors unchanged).

### F6 — MEDIUM — Period status and trial balance were not in observation / `get_credit_status`

**Status:** Implemented and verified.

- `src/farmbench/engine/ledger.ts#ledgerObservationSlice` adds a compact
  `{ balanced, periodStatus, trialBalanceDigest }` slice.
- `buildObservation` publishes it as `observation.ledger`; `get_finance`
  adds `ledger`; `get_credit_status` adds `periodStatus` and `trialBalance`.
- Evidence: `probes/probe-closed-period.seed1.v2.out` →
  `orientation.observationLedger`, `financeHasLedger: true`,
  `creditHasPeriodStatus: true`, `creditHasTrialBalance: true`.

### F7 — LOW — Raw journal postings were not exposed to the agent

**Status:** Implemented and verified.

- `get_balance_sheet` now returns a bounded `recentPostings` view (newest 25:
  `id`, `day`, `phase`, `tick`, `memo`, `entries`), so an agent can inspect the
  journal to confirm a post-close mutation was rejected.
- Evidence: `probes/probe-closed-period.seed1.v2.out` →
  `orientation.recentPostingsCount: 1`.

### Behaviour changes and stale artifacts

- A closed crop year now seals at year rollover (after day 365 Night) rather
  than accepting a manual mid-year close. This changes the ledger state after
  a year rollover, so any committed golden/reference artifact whose state hash
  or ledger snapshots extend past a year boundary is stale. Affected:
  `docs/reference/scripted-year-baseline.json` (and any reference check that
  re-runs a full year). These artifacts were **not** regenerated per
  instructions; recompute them on a machine with the full reference budget.
- `probes/probe-closed-period.seed1.ts` encoded the old contract (mid-year
  `close_period` success and tick-watermark semantics) and is left untouched as
  prior evidence; `probes/probe-closed-period.seed1.v2.ts` (+ `.out`) is the
  post-fix probe.
- The pre-existing failure in
  `tests/unit/p0-canonical-persistence.test.ts` (`sellSpotLot` diesel message)
  is unrelated to this lens and untouched.
