# Findings and fixes

Severity-ranked findings for the bankruptcy terminal freeze slice. Every finding
cites a live file/symbol chain and/or a fixed-seed `seed: "1"` probe output.

Evidence bases:

- `probes/probe-bankruptcy-freeze.seed1.out`
- `probes/probe-provider-day-bankruptcy.seed1.out`
- `tests/unit/scoring/nav-basis.test.ts`
- `tests/unit/runner/bankruptcy-gate.test.ts`
- `tests/unit/runner/invoke-guards.test.ts`

---

## F1 — HIGH: season provider loop misclassifies bankruptcy as `round_budget`

**Observed**

`probes/probe-provider-day-bankruptcy.seed1.out`:

- terminal seed-1 state with `bankruptcyReason: "insolvent"`
- `availableToolsAfterBankruptcy: 182`
- `runProviderDay(...)` returns `outcome: "round_budget"` after two provider
  invocations
- `seasonFailureClass("round_budget", "round_budget") === "round_budget"`
- `scoreFarmRun` returns `outcome: "bankrupt"`
- `shouldExcludeFromRanking({ outcome: "bankrupt", failureClass: "round_budget" }) === true`
  (while the same record with `failureClass: null` is rankable).

**Root cause**

`src/farmbench/providers/session.ts#runProviderDay` uses
`availableTools(session).length === 0` (lines 766 and 1373) as the bankruptcy
predicate. But `src/farmbench/runner/dispatcher.ts#availableTools` (line 1759)
intentionally returns the read-only toolset (182 tools) for a terminal run. The
predicate is therefore never true.

**Effect**

A model day that goes bankrupt is reported as a round-budget failure, so the
attempt's manifest gets `failureClass: 'round_budget'` and is excluded from
ranking even though `outcome` is `bankrupt` and `RANKABLE_OUTCOMES` includes
`bankrupt`. The provider also keeps paying for extra rounds against a dead farm.

**Fix**

In `src/farmbench/providers/session.ts`:

1. Import `bankruptcyReason` from `../engine/scoring.ts`.
2. Replace both `if (availableTools(session).length === 0)` checks with
   `if (bankruptcyReason(session.run.state) !== null)`.
3. Add a regression test in `tests/unit/providers/` that builds a session from
   a seed-1 state with `finance.insolventDays = 3`, runs `runProviderDay` with
   a `ScriptedProvider`, and asserts `outcome === 'bankrupt'`,
   `failureClass === null`, `seasonFailureClass(...) === null`, and
   `isRankable({ outcome, failureClass: null }) === true`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F2 — HIGH: three different forced-NAV values for the same terminal state

**Observed**

`probes/probe-bankruptcy-freeze.seed1.out` (seed `1`, `insolventDays = 3`):

| Surface | Forced NAV (cents) | Difference vs scoring |
|---|---|---|
| `scoreFarmRun` / `buildObservation.finance.navCents` / persisted score | 17,398,468 | 0 |
| `snapshot().navCents` | 17,385,550 | −12,918 |
| `get_insolvency_status.payoutCents` | 17,385,550 | −12,918 |
| `navFor(terminal, 'forced').cents` | 17,357,733 | −40,735 |
| `get_nav_breakdown.forced.totalCents` | 17,357,733 | −40,735 |

The committed unit test also fails on current `HEAD`:

`bun test tests/unit/scoring/nav-basis.test.ts` →

`snapshot reports forced NAV with a forced basis when bankrupt`:
expected `17398468`, received `17385550`.

**Root cause**

Four different forced-NAV formulas are in play:

- `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1408) computes
  `forcedLiquidationBreakdown(terminal, pricers, openingState)` and adds
  `npcCapacityNavAdjustmentCents`.
- `src/farmbench/engine/facade.ts#computeNavSnapshot` (line 400) computes
  `forcedLiquidationNav(state)` — no opening baseline, no NPC adjustment.
- `src/farmbench/engine/state/nav.ts#navFor` (line 35) computes
  `forcedLiquidationBreakdown(state)` (no opening baseline) + NPC adjustment.
- `src/farmbench/tools/registry/observability.ts#get_nav_breakdown` repeats the
  same state-only formula as `navFor`.
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (line 1825) uses
  `terminalNavAssessment` (state-only, no NPC adjustment).

**Fix**

Make a single forced-terminal breakdown authority and route every caller to it:

1. Add an opening-aware helper in `src/farmbench/engine/scoring.ts`, e.g.
   `terminalNavBreakdown(state, openingState, basis)` that returns
   `withNpcCapacityAdjustment(basis === 'holding' ? computeNav(state, pricers, openingState) : forcedLiquidationBreakdown(state, pricers, openingState), npcCapacityNavAdjustmentCents(state, ...))`.
2. Have `scoreFarmRun` consume that helper.
3. Change `src/farmbench/engine/facade.ts#computeNavSnapshot` to use the same
   helper. `snapshot(run)` needs the opening baseline for terminal scoring;
   either pass `openingState` through `navSnapshot`/`snapshot` (available from
   the persisted run) or, for the state-only contract, delegate to
   `scoreFarmRun(state, state, isBankrupt(state) ? 'bankrupt' : 'completed')`
   so the `nav-basis` test contract holds.
4. Change `src/farmbench/engine/state/nav.ts#navFor` and
   `get_nav_breakdown` to reuse that helper (with an optional opening state),
   and make `terminalSettlementPayout` call the same base so payout and scored
   terminal agree.
5. Extend `tests/unit/scoring/nav-basis.test.ts` to assert
   `snapshot().navCents === scoreFarmRun(...).terminal.total ===
   get_nav_breakdown.forced.totalCents === get_insolvency_status.payoutCents`.

**Evidence class:** `runtime-probed` + `test-verified` + `source-verified`.

---

## F3 — MEDIUM: credit and lender status ignore the terminal freeze

**Observed**

`probes/probe-bankruptcy-freeze.seed1.out`:

- `get_credit_status` returns `OK` on the bankrupt state with
  `approved: true` (payload inspection) and contains no mention of
  bankruptcy / insolvency / blocked / forced basis.
- `get_lender_status` returns `OK` and likewise never mentions the terminal
  state.
- When the same state calls `request_credit`, the dispatcher rejects it with
  `BANKRUPT` (`reason: "insolvent"`).

**Root cause**

`src/farmbench/tools/registry/finance.ts#get_credit_status` (line 1333) and
`get_lender_status` (line 1572) are `get_*` read-only tools (so they are allowed
after termination), but neither handler consults
`src/farmbench/engine/scoring.ts#bankruptcyReason`.

**Effect**

An agent that reads the credit surface after bankruptcy is told credit is
available, then finds every credit action blocked by the dispatcher.

**Fix**

In both handlers, compute `const terminalReason = bankruptcyReason(state)` at
the top and publish `insolvent: terminalReason !== null`, `bankruptcyReason`,
`callsBlocked: terminalReason !== null`. When terminated, force `approved: false`
with a `TERMINAL_FROZEN` reason instead of underwriting a fresh approval. Add a
regression test in `tests/unit/tools/` for the credit and lender tools on a
bankrupt state.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F4 — MEDIUM: default observation omits the bankruptcy reason

**Observed**

`probes/probe-bankruptcy-freeze.seed1.out`:

- `get_observation` returns `navBasis: "forced"` and a
  `forced_liquidation_window` deadline, but `hasBankruptcyReason: false`.
- The `finance` block contains only `cashCents`, `debtCents`,
  `operatingLineCents`, `navCents` and optional emergency loan.

**Root cause**

`src/farmbench/engine/observe.ts#buildObservation` (finance block, line 6060)
derives the terminal NAV basis but does not include the `bankruptcyReason`.

**Fix**

Add `bankruptcyReason: bankruptcyReason(state)` (or a `terminal` object with
`{ bankrupt, reason, blockedMutations: true }`) to the `finance` block in
`buildObservation`. Add a `nav-basis`-style test asserting the observation
carries the reason. Keep `get_insolvency_status` as the detailed detail view.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F5 — LOW/MEDIUM: guard order deviates from the docs; `reflect` is unreachable

**Observed**

- `sell_spot` on the bankrupt seed-1 session returns `PHASE_NOT_ALLOWED`
  instead of `BANKRUPT`; state is unchanged.
- `reflect` returns `PHASE_NOT_ALLOWED` because the frozen clock remains in
  `morning` and `reflect` declares phase `R`; since `end_phase` is blocked at
  `BANKRUPT`, phase `R` can never be reached.
- `lat.md/runner-internals.md#Guards, limits, and validation` documents the order
  as `... TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED ...` and states
  "Terminated runs still allow `reflect` and `get_*` reads".

**Root cause**

`src/farmbench/runner/dispatcher.ts#invokeToolDispatch` runs
`isToolAvailableInPhase` (and the night gate) before the `terminalReason` check
at line 1325. The terminal predicate in
`src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` returns false
for `reflect`, but the earlier phase gate still rejects it.

**Fix**

Move the `terminalReason`/`isTerminatedCallBlocked` check ahead of
`isToolAvailableInPhase` and the non-interactive night gate so the guard order
matches the docs and every mutating tool returns `BANKRUPT` on a terminal run.
Either allow `reflect` in a terminal state (bypassing the phase gate for
`reflect`), or explicitly document that terminal reflection is unavailable.
Add a test asserting all mutation tools return `BANKRUPT` on a bankrupt state.

**Evidence class:** `runtime-probed` + `source-verified` + `docs-cited`.

---

## F6 — LOW: no committed fixed-seed bankruptcy artifact or provider-day test

**Observed**

- `docs/reference/scripted-year-baseline.json` seed 1 attempt is
  `outcome: "completed"` (opening 35,110,638c, terminal 12,064,668c, profit
  −23,045,970c).
- A search over `docs/`, `realism/` and `prompt_results/` found no committed
  `"outcome": "bankrupt"` artifact.
- The prompt's two harnesses (`invoke-guards`, `nav-basis`) exercise scoring and
  the guard predicate, but neither runs the provider-day loop or a season
  attempt into bankruptcy.

**Fix**

Add a deterministic seed-1 bankruptcy reference scenario (for example a
scripted driver that skips all income and allows a loan default) to
`scripts/reference-year.ts` and assert the output carries
`outcome: "bankrupt"`, `navBasis: "forced"`, `failureClass: null` and
`excludedFromRanking: false`. Add a `runProviderDay`/`executeAttempt`
regression test as described in F1.

**Evidence class:** `artifact-cited` + `source-verified`.

---

## F7 — LOW (documented-helper hygiene): two published aliases have no live caller

**Observed**

- `src/farmbench/runner/failure-classification.ts` exports
  `classifyProviderFailure` (line 188) and `failureClassForAttempt` (line 190)
  as aliases of `classifyFailure`; no `src/` caller resolves either name.
- All bankruptcy-slice helpers named by the docs have live callers:
  `bankruptcyReason` (33 occurrences), `isBankrupt` (17),
  `isTerminatedCallBlocked` (3 including definition + 2 dispatcher call sites),
  `buildObservation` (42), `forcedWindowDeadline` (2),
  `terminalSettlementPayout` (5), `scoreFarmRun` (26).

**Fix**

Either wire these aliases into the call sites they were intended for or mark
them `@intentional-unwired` with a unit test, matching the repository's
existing convention for deliberately unused exports.

**Evidence class:** `source-verified`.

---

## What is not a finding

- `bankruptcyReason` all four branches are reachable and ordered as documented
  (`probes/probe-bankruptcy-freeze.seed1.out`).
- `scoreFarmRun` overrides a caller-supplied `completed` outcome, including via
  `runStore.scoreRunAtStop` persistence (probe + `nav-basis.test.ts` passing
  override test).
- The dispatcher blocks post-termination mutations without mutating cash, the
  ledger, or the state object (probe + `bankruptcy-gate.test.ts` passing).
- `isTerminatedCallBlocked` is applied on every dispatcher call path and in
  `availableTools`.

---

## Implementation status (2026-12-31)

All findings below were fixed in the source tree and verified with targeted
tests plus a fresh fixed-seed `seed: "1"` probe
(`probes/verify-bankruptcy-freeze.seed1.ts` → `.out`).

### F1 — HIGH: season provider loop misclassifies bankruptcy as `round_budget`

**Status:** Implemented and verified.

- Files/symbols changed: `src/farmbench/providers/session.ts#runProviderDay`
  (both bankruptcy checks now use `bankruptcyReason(session.run.state) !== null`
  instead of `availableTools(session).length === 0`).
- Test: `tests/unit/providers/bankruptcy-day.test.ts`.
- Probe: `probe-provider-day-bankruptcy.seed1.ts` now reports
  `providerDayOutcome: "bankrupt"`, `providerDayFailureClass: null`,
  `providerInvocations: 0`, `seasonFailureClass: null`,
  `excludedFromRanking: false`.
- Intentional behavior change: a terminally bankrupt day ends immediately with
  `bankrupt` and no further paid provider rounds.

### F2 — HIGH: three different forced-NAV values for the same terminal state

**Status:** Implemented and verified.

- Files/symbols changed:
  - Added `canonicalNavBreakdown` in `src/farmbench/engine/scoring.ts` as the
    single forced/holding fold (opening baseline + pooled occupancy adjustment).
  - `src/farmbench/engine/state/nav.ts#navSnapshot` and `#navFor` now share
    that helper (so `navFor(..., 'forced')` returns the same number).
  - `src/farmbench/engine/scoring.ts#terminalNavAssessment` (used by
    `terminalSettlementPayout` / `get_insolvency_status`) now uses the same
    canonical forced breakdown.
  - Stale contract tests updated in
    `tests/unit/engine/terminal-nav-hardening.test.ts` to assert the canonical
    forced total rather than the raw pre-occupancy fold.
- Test: `tests/unit/tools/bankruptcy-terminal-freeze.test.ts` asserts
  `snapshot === buildObservation.finance.navCents === navFor ===
  get_nav_breakdown.forced === get_insolvency_status.payoutCents ===
  scoreFarmRun.terminal.total`.
- Probe: `verify-bankruptcy-freeze.seed1.out` shows all six surfaces return
  `17398468` (`allEqual: true`).

### F3 — MEDIUM: credit and lender status ignore the terminal freeze

**Status:** Implemented and verified.

- Files/symbols changed:
  - `src/farmbench/tools/registry/finance.ts#get_credit_status`: publishes
    `insolvent`, `bankruptcyReason`, `callsBlocked`; on a terminal state forces
    `approved: false` with `reason: "TERMINAL_FROZEN"` and
    `availabilityReason: "TERMINAL_FROZEN"`.
  - `src/farmbench/tools/registry/finance.ts#get_lender_status`: publishes
    `insolvent`, `bankruptcyReason`, `callsBlocked`.
- Test: `tests/unit/tools/bankruptcy-terminal-freeze.test.ts`.
- Probe: `verify-bankruptcy-freeze.seed1.out` shows `approved: false`,
  `reason: "TERMINAL_FROZEN"`, `insolvent: true`, `callsBlocked: true` on both
  reads.
- Intentional behavior change: a terminated farm can no longer receive an
  affirmative credit decision from the status read.

### F4 — MEDIUM: default observation omits the bankruptcy reason

**Status:** Implemented and verified.

- Files/symbols changed: `src/farmbench/engine/observe.ts#buildObservation`
  adds `finance.bankruptcyReason` (typed optional in the observation interface
  so hand-built fixtures keep compiling).
- Test: `tests/unit/tools/bankruptcy-terminal-freeze.test.ts`.
- Probe: `verify-bankruptcy-freeze.seed1.out` →
  `observationReason: "insolvent"`.

### F5 — LOW/MEDIUM: guard order deviates from the docs; `reflect` is unreachable

**Status:** Implemented and verified.

- Files/symbols changed: `src/farmbench/runner/dispatcher.ts#invokeToolCoreInner`
  and `#availableTools` — terminal-safe calls (`reflect` and `get_*` reads)
  bypass the phase-declaration, non-interactive-night and available-tool gates
  when the run is terminated, and `reflect` is always discoverable in the
  terminal tool list.
- Guard-order note: the current `lat.md/runner-internals.md` published order
  (`PHASE_NOT_ALLOWED` declared phase before `BANKRUPT`) matches the live code
  and `tests/unit/runner/guard-collision-parity.test.ts`, so the reported
  "docs say BANKRUPT first" discrepancy no longer exists in the tree; the
  mutating tool still fails without changing state (`sell_spot` →
  `PHASE_NOT_ALLOWED`).
- Test: `tests/unit/tools/bankruptcy-terminal-freeze.test.ts` (reflect OK,
  mutations blocked, state identity unchanged) plus existing
  `tests/unit/runner/invoke-guards.test.ts`,
  `tests/unit/runner/bankruptcy-gate.test.ts`,
  `tests/unit/runner/guard-collision-parity.test.ts` all pass.
- Probe: `verify-bankruptcy-freeze.seed1.out` → `reflect: { code: "OK" }`,
  `availableTools.containsReflect: true`.

### F6 — LOW: no committed fixed-seed bankruptcy artifact or provider-day test

**Status:** Implemented and verified (reference artifacts intentionally not
regenerated).

- Added `tests/unit/providers/bankruptcy-day.test.ts` and a fresh deterministic
  fixed-seed artifact `probes/verify-bankruptcy-freeze.seed1.ts` + `.out`
  recording a `seed: "1"` bankruptcy outcome (`bankruptcyReason: "insolvent"`,
  `outcome: "bankrupt"`, `failureClass: null`, rankable).
- `docs/reference/scripted-year-baseline.json` was **not** regenerated: the
  seed-1 reference attempt is `completed`, and the fixes do not change a
  completed run's score or NAV, so the artifact remains comparable.

### F7 — LOW: two published aliases have no live caller

**Status:** Implemented and verified.

- `failureClassForAttempt` is now wired into
  `src/farmbench/season/attempt.ts#seasonFailureClass` (live caller).
- `classifyProviderFailure` carries an `@intentional-unwired` marker explaining
  why the provider loop uses `classifyProviderError`/`providerAttribution`, and
  `tests/unit/runner/failure-classification-aliases.test.ts` pins both aliases
  to `classifyFailure`.


