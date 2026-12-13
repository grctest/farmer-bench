# Findings and fixes - bankruptcy terminal freeze (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 1, Medium 2, Low 2.

---

## BF-01 - Paid `get_` mutation is not blocked after bankruptcy

- **Severity:** High
- **File/symbol:** `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`;
  `src/farmbench/tools/registry/info-advice.ts#get_advice`; caller
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- **Live-caller chain:** `dispatcher.ts:1206-1216` calls `isTerminatedCallBlocked(name)`;
  `invokeTool` reaches it through the core (`dispatcher.ts:1008`), and `invokeDirectTool`
  delegates to the same core (`runner/scripted.ts:1359-1370`).
- **Why:** the predicate is `name !== 'reflect' && !name.startsWith('get_')`
  (`invoke-guards.ts:18-20`), while the canonical read-only predicate is `isReadOnlyTool`,
  which honours an explicit `readOnly: false` (`tools/registry-types.ts:128-131`).
  `get_advice` is `readOnly: false` (`info-advice.ts:238-243`) because it can post a
  professional-fee ledger entry and move cash (`info-advice.ts:626-645`) and charge owner hours
  (`:681-691`). After bankruptcy in M/A/E it passes the `BANKRUPT` guard, passes
  `availableToolsForSession` (`dispatcher.ts:523-540`), and mutates cash/ledger extended
  systems; only the Night gate rejects it earlier (`dispatcher.ts:1163-1183`). This can move
  the terminal NAV feeding scoring.
- **Exact fix:** consume the resolved tool definition:
  `isTerminatedCallBlocked(tool: Pick<ToolDefinition,'name'|'readOnly'>)` returning
  `tool.name !== 'reflect' && !isReadOnlyTool(tool)`, and call it with the tool resolved at
  `dispatcher.ts:1069`. Keep `reflect` allowed.
- **Positive regression scenario:** in a bankrupt morning session with cash, `get_advice` on a
  paid source returns `BANKRUPT` and `session.run.state` is identical by reference.
- **Negative regression scenario:** a solvent session still gets `OK` and posts the fee;
  `get_observation` and `reflect` remain callable when bankrupt.

---

## BF-02 - Snapshot and envelope NAV omit the NPC capacity adjustment applied by scoring

- **Severity:** Medium
- **File/symbol:** `src/farmbench/engine/facade.ts#computeNavSnapshot`, `#navSnapshot`,
  `#snapshot`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#npcCapacityNavAdjustmentCents`
- **Live-caller chain:** `snapshot()` (`facade.ts:435-443`) -> `navSnapshot` (`:408-432`) ->
  `computeNavSnapshot` (`:399-406`); tool envelopes call `navSnapshot` via `snapshotCached`
  (`dispatcher.ts:654-680`); scoring applies the adjustment inside `scoreFarmRun`
  (`scoring.ts:1346-1372`).
- **Why:** `computeNavSnapshot` returns `computeNav(state).total` or
  `forcedLiquidationNav(state)`, while `scoreFarmRun` subtracts
  `npcCapacityNavAdjustmentCents` (up to 20 bps at full elevator booking,
  `scoring.ts:1279-1299`). With the shipped competitor catalog booking the full elevator
  capacity (`catalog/data/competitors/competitors.json`;
  `engine/competitor-arena.ts:110-150`), the two surfaces differ by 0.2% for positive NAV. The
  adjustment is not documented in `lat.md/scoring.md` and untested (no test names it).
- **Exact fix:** make `computeNavSnapshot` delegate to the scoring fold, e.g.
  `const score = scoreFarmRun(state, state); return { navCents: score.terminal.total, navBasis: score.outcome === 'completed' ? 'holding' : 'forced' };`
  or move the NPC adjustment into `computeNav`/`forcedLiquidationBreakdown` so every caller
  shares one fold.
- **Positive regression scenario:** with booked elevator capacity and positive NAV,
  `snapshot(run).navCents === scoreFarmRun(state, state).terminal.total` for solvent and
  bankrupt states.
- **Negative regression scenario:** a state with no competitor arena keeps the plain mark.

---

## BF-03 - Terminal reason is hidden after bankruptcy

- **Severity:** Medium
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#availableTools`;
  `src/farmbench/providers/session.ts#runProviderDay`;
  `src/farmbench/tools/registry/finance.ts#get_insolvency_status`;
  `src/farmbench/engine/observe.ts#buildObservation`
- **Live-caller chain:** `availableTools` feeds the prompt tool list
  (`providers/prompt.ts:329`, `644`, `1066`), `play.ts:128`, and the provider loop's terminal
  check (`providers/session.ts:598`, `1172`). `get_insolvency_status` is registered at
  `finance.ts:1657-1690`.
- **Why:** after bankruptcy `availableTools` returns `[]` (`dispatcher.ts:1632-1634`) even
  though `isTerminatedCallBlocked` deliberately keeps `get_*` and `reflect` callable. The
  provider loop treats the empty list as terminal, so the agent can never call
  `get_insolvency_status` - the only view that publishes the reason, liquidation order,
  recovery and discharge - after the reason exists. `Observation` has no bankruptcy field,
  only the forced-window deadline and the forced NAV basis.
- **Exact fix:** return the permitted terminal tools instead of `[]` (e.g. `reflect` plus
  tools where `!isTerminatedCallBlocked(tool)`), and make `runProviderDay` test
  `isBankrupt(session.run.state)` explicitly rather than an empty tool list. Alternatively add
  `bankrupt` and `bankruptcyReason` to `Observation.finance`.
- **Positive regression scenario:** in a bankrupt session `availableTools` contains
  `get_insolvency_status` and `get_observation`; calling the former returns `insolvent: true`
  with the reason; the provider still reports the `bankrupt` outcome.
- **Negative regression scenario:** the solvent tool list is unchanged.

---

## BF-04 - Documented guard precedence differs from the implementation

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`;
  `lat.md/runner-internals.md:29`
- **Why:** the doc order is `ROUND_BUDGET -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL ->
  TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED`, but phase rejection
  (`dispatcher.ts:1099-1113`) and the Night non-interactive gate (`:1163-1183`) both run before
  the `BANKRUPT` check (`:1206-1216`). A bankrupt phase-mismatched call reports
  `PHASE_NOT_ALLOWED`.
- **Exact fix:** hoist the terminal check just after the `UNKNOWN_TOOL` block (around
  `dispatcher.ts:1098`) so `BANKRUPT` wins for blocked calls, or correct the doc.
- **Positive regression scenario:** a bankrupt session calling a tool not declared for the
  phase gets `BANKRUPT`.
- **Negative regression scenario:** a solvent session gets `PHASE_NOT_ALLOWED`.

---

## BF-05 - Credit and lender views do not surface the bankruptcy reason

- **Severity:** Low
- **File/symbol:** `src/farmbench/tools/registry/finance.ts#get_credit_status`,
  `#get_lender_status`; `src/farmbench/engine/observe.ts#buildObservation`
- **Why:** `get_credit_status` publishes `defaultedLoanId` (`finance.ts:1348`) and
  `get_lender_status` publishes `defaultedLoanId`/`enforcementActive` (`:1627-1646`), but
  neither publishes `bankruptcyReason` or an insolvent flag, and the observation finance block
  has only cash/debt/line/NAV. The agent must know `get_insolvency_status` exists - and after
  bankruptcy it cannot call it (BF-03).
- **Exact fix:** add `bankruptcyReason: bankruptcyReason(state)` and
  `insolvent: reason !== null` to both payloads and to `Observation.finance`.
- **Positive regression scenario:** a defaulted state reports `reason: 'loan_default'` in all three views.
- **Negative regression scenario:** a solvent state reports `reason: null` with no new alert.

---

## Confirmed good (not re-reported)

- `bankruptcyReason` is the single decision authority shared by scoring, snapshot basis,
  dispatcher and the scripted runner (`scoring.ts:1072-1074`, `1328`, `1817-1838`;
  `dispatcher.ts:1207`; `dispatcher-scripted.ts:89`).
- A caller-supplied `completed` outcome is overridden (`scoring.ts:1326-1329`; test
  `tests/unit/scoring/nav-basis.test.ts:44-56`).
- The engine freezes a bankrupt run (`facade.ts:340-342`; `phase-advance.ts:299-326`).
- `isTerminatedCallBlocked` is applied in the dispatcher (`dispatcher.ts:1208`).
