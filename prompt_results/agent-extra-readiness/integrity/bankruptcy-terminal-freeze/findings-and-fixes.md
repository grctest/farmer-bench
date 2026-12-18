# Findings and fixes — bankruptcy terminal freeze

Severity-ranked findings for the lens: *bankruptcy freezes settlement and blocks post-termination calls identically in
snapshots, dispatcher and scoring*. Each finding cites a file/symbol pair and its live-caller chain (or its
dead-caller evidence). No tests or simulations were run (runner brief).

Counts: **1 Critical, 1 High, 6 Medium, 4 Low**.

---

## BT-01 (Critical) — A bankrupt provider attempt cannot end as `bankrupt`

**Evidence**

- `runProviderDay` returns `result('bankrupt', null)` only on `availableTools(session).length === 0`
  (`src/farmbench/providers/session.ts:757-759, 1353-1355`).
- `availableTools` (`src/farmbench/runner/dispatcher.ts:1718-1746`) keeps terminal-safe tools after bankruptcy via
  `isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:17-24`); `get_observation` is phase `'*'`
  (`src/farmbench/tools/registry/observe.ts:312-320`), so the list is never empty.
- `endPhase` freezes after bankruptcy (`src/farmbench/engine/facade.ts:336-338`), so `end_phase`/`end_day` cannot
  advance the clock; the day falls through to `round_budget` (`providers/session.ts:1364-1371`).

**Caller chain:** `executeAttempt` → `runProviderDay` → `availableTools` → `isTerminatedCallBlocked` (non-empty always)
→ `round_budget` → `seasonFailureClass` preserves it (`src/farmbench/season/attempt.ts:117-135`) →
`excludedFromRanking` (`src/farmbench/runner/rankability.ts:71-85`).

**Impact:** a mid-season bankruptcy is not rankable, contrary to `lat.md/scoring.md:55` ("Only clean completed and
bankrupt outcomes rank"). It also feeds BT-02.

**Fix:** detect termination from the authority, not from tool-list emptiness:

```ts
// src/farmbench/providers/session.ts, top of the phase loop
if (bankruptcyReason(session.run.state) !== null) return result('bankrupt', null);
```

Keep the empty-tool check as a separate condition. Then `seasonFailureClass('bankrupt', ...)` returns `null` and the
manifest is a clean bankrupt attempt.

---

## BT-02 (High) — `bankrupt` + failure class is rejected by the result-record validator

**Evidence**

- `validateRunResultRecord` throws when `score.outcome` is `completed`/`bankrupt` and `failureClass` is set
  (`src/farmbench/runner/results.ts:499-507`).
- `failManagedRun` (`src/farmbench/season/attempt.ts:744-754` → `src/farmbench/persistence/run-manager.ts:250-265`) persists
  a score whose outcome is `bankrupt`, then `persistManagedRunResult` (`run-manager.ts:294-330`) calls
  `createRunResultRecord` (`results.ts:420-451`) with the failure class and throws.
- The throw escapes to `executeAttemptInner`'s catch (`attempt.ts:794-826`) and is recorded as `harness_error` by
  `orchestrateSeason` (`src/farmbench/season/orchestration.ts:434-457`), with the manifest rebuilt from the *opening*
  state (`orchestration.ts:487-504` → `attempt.ts:236-294`).
- Without persistence the manifest keeps `bankrupt` + `round_budget`; `manifestsToResultRecords`
  (`src/farmbench/season/reports.ts:207-231`) then throws in `buildSeasonReport` (`reports.ts:353-355, 372-374`).

**Impact:** a bankruptcy is published as a harness error (excluded, same-seed replacement required) or crashes season
reporting. Terminal evidence is lost from the manifest.

**Fix:** fixing BT-01 removes the live trigger. Harden the validator policy as well: either state the rule as
"bankrupt attempts must not carry a failure class" and add a bankruptcy regression test, or split the fields
(`bankruptcyReason` on the score, `failureClass` for the failure) so the two are not overloaded. Do not silently drop
the failure class.

---

## BT-03 (Medium) — Night settlement continues after a default is recorded in the same Night

**Evidence**

- `runTick` advances the clock then runs systems with no bankruptcy re-check (`src/farmbench/engine/tick.ts:83-120`).
- `endPhase` checks `isBankrupt` only before the tick (`src/farmbench/engine/facade.ts:329-338`).
- `serviceDueTermLoans` (`src/farmbench/engine/finance.ts:641-700`, sets `defaultedLoanId` at 682-698) runs from
  `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts:63-103`), which the composer calls at
  `src/farmbench/engine/finance-system.ts:182`; later passes (`finance-system.ts:183-192`) keep posting, e.g.
  `inventoryCarryChargeNight` (`finance-system.ts:62-99`, called at 188).

**Impact:** terminal cash/NAV include post-bankruptcy postings within the declaring Night. Bounded to one Night, but it
contradicts the documented freeze and makes the terminal mark depend on pass order.

**Fix:** re-check `bankruptcyReason(next)` between finance passes (or between tick systems) and break on a reason. If
posting order changes, schedule a golden review.

---

## BT-04 (Medium) — Terminal settlement posting is advisory-only

**Evidence**

- `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:192-229`) returns `ledgerEntries` and `cashAfterCents`;
  the attempt stores them on the manifest (`attempt.ts:636-639, 654`) and never applies them (no other consumer of
  those fields).
- `liquidationDay` is never supplied by a live caller (`attempt.ts:636-639`; `src/farmbench/tools/registry/finance.ts:1789-1793`
  passes `undefined`), so `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts:1702-1758`) always settles in
  place (1714-1715) and `LIQUIDATION_WINDOW_CLOSED` is unreachable outside `terminalLiquidationBeatsHolding`
  (`scoring.ts:1768-1784`).

**Impact:** the manifest advertises a settlement that did not happen; `cashAfterCents` is fictional relative to the run.

**Fix:** either apply the posting before scoring and persist the settled state, or rename/mark the record advisory and
remove `ledgerEntries`/`cashAfterCents`. Thread a real `liquidationDay` if the window gate is meant to be live.

---

## BT-05 (Medium) — `PHASE_NOT_ALLOWED` precedes `BANKRUPT`, contrary to the documented guard order

**Evidence**

- Documented order: `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`
  (`lat.md/runner-internals.md:29`, `src/farmbench/runner/invoke-guards.ts:1-7`).
- Actual: phase checks at `src/farmbench/runner/dispatcher.ts:1178-1192` and `1242-1262`, prerequisite at `1264-1283`,
  `BANKRUPT` at `1285-1295`, `LIMIT_REACHED` at `1328-1344`.

**Impact:** in the terminal state a phase-invalid mutation reports `PHASE_NOT_ALLOWED` (or `ROUND_BUDGET_EXHAUSTED`
once rounds are spent, which is documented) instead of `BANKRUPT`. The agent may infer it can retry in another phase.
No settlement leak: the call is refused.

**Fix:** move the `BANKRUPT` block above the phase guards (and the prerequisite check before them to match the
documented order), or update both the docs and the header if the current order is intended.

---

## BT-06 (Medium) — Terminal finance readouts publish holding NAV

**Evidence**

- `get_insolvency_status` computes `navCents = computeNav(state).total` while `insolvent: true`
  (`src/farmbench/tools/registry/finance.ts:1775-1820`, NAV at 1798-1803) and mixes it with a forced-derived
  `payoutCents` (1787-1797, 1815); `advisoryOnly: true` (1816).
- `get_lender_status` computes and publishes `Math.max(0, computeNav(state).total)`
  (`finance.ts:1500-1773`, 1522-1527, 1665).
- Contrast: `snapshot` (`src/farmbench/engine/facade.ts:396-402`) and `buildObservation`
  (`src/farmbench/engine/observe.ts:4400`) use forced NAV when bankrupt.

**Impact:** three different NAV numbers for one terminal state, none basis-labeled; the terminal view can suggest
solvency while the dispatcher blocks everything.

**Fix:** use `terminalNavCents(state)` (or the `isBankrupt` branch) in both tools, publish `navBasis`, and add a
`blockedTools` / `terminalCallsBlocked` field to `get_insolvency_status` derived from `isTerminatedCallBlocked`.
`get_lender_status` should also publish `bankruptcyReason`.

---

## BT-07 (Medium) — Bankruptcy is not surfaced in the observation/prompt

**Evidence**

- `Observation.finance` has `navCents` but no basis and no reason (`src/farmbench/engine/observe.ts:2806-2818, 4391-4401`).
- No bankruptcy alert/notice exists in `src/farmbench/engine/`.
- The only signal is `forcedWindowDeadline` (`src/farmbench/engine/scoring.ts:1831-1877`), appended after the sorted deadlines
  (`observe.ts:4304-4307`; sorted at `observe-views.ts:5148-5150`) and then truncated to eight by the prompt
  (`src/farmbench/providers/prompt.ts:464`).

**Impact:** on a busy farm the agent sees mutations disappear with no stated reason; the forced NAV looks like an ordinary NAV drop.

**Fix:** add `bankruptcyReason` and `navBasis` to the observation's finance view, emit a high-severity terminal alert,
and insert the forced deadline into the sorted list rather than appending it.

---

## BT-08 (Medium) — The forced-window deadline recommends `sell_spot` when bankruptcy already blocks it

**Evidence**

- `forcedWindowDeadline` sets `enablingTool: 'sell_spot'` even when `bankruptcyReason(state) !== null`
  (`src/farmbench/engine/scoring.ts:1831-1877`, enabling tool at 1876).
- `sell_spot` is a phase-`E` mutation without `readOnly: true` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:124-134`),
  so `isTerminatedCallBlocked` refuses it (`src/farmbench/runner/invoke-guards.ts:17-24`; `dispatcher.ts:1285`).
- The deadline is validated and published by `buildObservation` (`src/farmbench/engine/observe.ts:4287-4303`).

**Impact:** the only terminal deadline points at a tool the terminal guard blocks; following it wastes rounds.

**Fix:** when `bankruptcyReason(state) !== null`, set `enablingTool: 'get_insolvency_status'` (callable) or omit the
enabling tool and mark `blocked: true`. Keep `sell_spot` for the imminent-but-solvent case.

---

## BT-09 (Low) — Published NAV helpers have no live caller

**Evidence**

- `navFor` (`src/farmbench/engine/state/nav.ts:33-41`) returns the requested basis verbatim; `openingNavCents`
  (`nav.ts:26-29`) hardcodes `'holding'`.
- `openingNavCents` is re-exported through `src/farmbench/public/engine.ts:663` and `engine-core.ts:159`; `navFor` is an
  internal export. Both are documented in `lat.md/state-model.md:51-53`, and a repo-wide search finds no call site
  outside their own definitions/re-export.

**Impact:** latent basis bypass for any future terminal caller, and dead surface area today.

**Fix:** remove them from the public surface or make `navFor` refuse `holding` on a bankrupt state (or require an
explicit opt-in), and either add a live caller for `openingNavCents` or delete it.

---

## BT-10 (Low) — Contradictory terminal contracts in tests/docs

**Evidence**

- `tests/unit/runner/tool-dispatcher-continued.test.ts:69` expects `availableTools(session)` to equal `[]` for a bankrupt session.
- `tests/unit/runner/bankruptcy-gate.test.ts:36-50` expects the same list to contain `get_insolvency_status` and `get_observation` and to exclude `plant_field`.
- `lat.md/tests/unit-scoring.md` claims the nav-basis test pins a forced bankrupt season manifest, but
  `tests/unit/scoring/nav-basis.test.ts:88-111` only covers a completed one.

**Impact:** the stale `[]` assertion encodes the assumption behind BT-01; the missing bankrupt-manifest test lets BT-01/BT-02 pass unnoticed.

**Fix:** repair the stale assertion and add a bankrupt season-manifest test asserting
`outcome: 'bankrupt'`, `failureClass: null`, `navBasis: 'forced'`, `excludedFromRanking: false`.

---

## BT-11 (Low) — Idempotency cache survives termination

**Evidence**

- `invokeToolDispatch` returns a cached envelope before `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1039-1043`).
- The cache is cleared only on phase advance (`dispatcher.ts:824-827`), and `closePhaseAtRoundLimit` returns early when
  `endPhase` is frozen (`dispatcher.ts:804-808`; `src/farmbench/engine/facade.ts:336-338`).

**Impact:** replaying a successful pre-bankruptcy call with the same callId returns an old `OK` after termination without
running anything. No farm-state mutation, but a false success signal.

**Fix:** bypass the idempotency cache when `bankruptcyReason(session.run.state) !== null`, or clear it on the first
terminal observation.

---

## BT-12 (Low) — A leaderboard can be requested on the holding basis for bankrupt records

**Evidence**

- `rankedTerminalNav` (`src/farmbench/runner/results.ts:1122-1146`) returns `terminalBases.holding.total` for
  `basis: 'holding'` without consulting the outcome; `buildLeaderboard` accepts that basis
  (`results.ts:1160-1166, 1225-1234`).
- The default is `'forced'` (`src/farmbench/season/reports.ts:264-267`) and the README says bankruptcy forces the
  liquidation basis (`README.md:23`).

**Impact:** disclosed but contrary to the stated policy; a board could rank bankrupt runs on their holding mark.

**Fix:** throw when `basis === 'holding'` and the record's outcome is `bankrupt` (or its terminal basis is forced), the
same way a missing requested basis already refuses.

---

## Suggested fix order

1. BT-01 → BT-02 (one root cause; restores a clean, rankable bankrupt attempt).
2. BT-03, BT-04 (settlement semantics).
3. BT-05, BT-06, BT-07, BT-08 (terminal reporting and observability).
4. BT-09 to BT-12 (cleanup/hardening).
