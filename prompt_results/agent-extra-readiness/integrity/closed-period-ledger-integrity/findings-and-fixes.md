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

