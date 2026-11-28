# Findings and fixes — bankruptcy terminal freeze

Severity: **High** = one path keeps settling or caller overrides outcome on a normal path; **Medium** = agent-invisible freeze or doc/test gap; **Low** = auditability polish. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (Medium) — bankruptcy reason and blocked-call status are not agent-observable

**Evidence (`source-verified`).** `Observation.finance` (`observe.ts:2560-2570`) carries cash/debt/line/NAV only, no `bankrupt`/`reason`/`terminal` field (grep of `observe.ts` finds only the basis comment and the `terminalNavCents` call). `get_credit_status` (`finance.ts:924`) and `get_lender_status` (`:1029`) expose no bankruptcy state. The reason appears only in the `BANKRUPT` rejection envelope (`dispatcher.ts`), so the agent discovers termination by triggering a blocked call.

**Fix.** Add `terminal: {bankrupt: boolean, reason: string | null, basis: 'holding' | 'forced', blockedCalls: boolean}` to `Observation` and to both named tools, sourced from `bankruptcyReason(state)` and `isTerminatedCallBlocked`.

## F2 (Low) — stale guard-precedence documentation

**Evidence (`source-verified`).** `lat.md/runner-internals.md:5,29` and `src/farmbench/runner/invoke-guards.ts:11-17` describe different direct-vs-dispatcher guard precedence (direct checks `BANKRUPT` earlier). `invokeDirectTool` (`runner/scripted.ts:1373-1381`) now delegates to `invokeToolCore` (`dispatcher.ts:918`), so both paths use the dispatcher order. The docs are stale; there is no live divergence.

**Fix.** Update both to state that direct and dispatcher share `invokeToolCore` precedence until/unless a separate path is reintroduced.

## F3 (Low) — persisted snapshot carries no explicit terminal/outcome marker

**Evidence (`source-verified`).** `state_snapshot` rows store `state_json`/`state_hash` only (`migrations.ts:23-30,117-124`); "freeze" is conveyed through derived `navBasis`/score (`facade.ts:375-379`). A reader of the snapshot JSON must recompute `bankruptcyReason`.

**Fix.** Add `outcome`/`terminalReason` to `RunNavSnapshot` and to the persisted score schema so `readRun` can expose them directly.

## F4 (Low) — silent caller-outcome override

**Evidence (`source-verified`).** `scoreFarmRun` (`scoring.ts:968-977`) replaces a caller `completed` with `bankrupt` without recording the requested outcome; `run-store.ts:429`, `season/attempt.ts:580`, `runner/personas.ts:456` pass outcomes that may be overridden. `tests/unit/scoring/nav-basis.test.ts:45-55` source-specifies the override behavior (`committed-artifact`).

**Fix.** Include `overriddenOutcome` in the score breakdown when `outcome !== undefined && outcome !== resolvedOutcome`.

## F5 (Low) — name-based read-only allowlist in the terminated guard

**Evidence (`source-verified`).** `isTerminatedCallBlocked` (`invoke-guards.ts:27-29`) allows any tool whose name starts with `get_`, independent of `isReadOnlyTool` (`tools/registry-types.ts`). A future paid `get_*` mutation would slip through the freeze.

**Fix.** Combine the prefix check with `isReadOnlyTool(name)`.

## Verified working (not findings)

- `bankruptcyReason` (`scoring.ts:1422`) is a single authority used across scoring, dispatcher, observation, snapshots and phase control (`source-verified`).
- `scoreFarmRun` overrides a caller-supplied `completed` with `bankrupt` (`source-verified`; `committed-artifact` in `nav-basis.test.ts`).
- Dispatcher blocks all non-`reflect`/`get_` calls after termination in both invoke paths (`invokeToolCore`) (`source-verified`).
- Snapshot and observation both use forced-liquidation NAV when bankrupt (`facade.ts:375-379`, `observe.ts:2567-2569`) (`source-verified`).
- `tests/unit/runner/invoke-guards.test.ts:8-15` source-specifies the blocked-call predicate (`committed-artifact`).

## Now-fixed since the prior audit

None for this lens. Current `scoring.ts`, `invoke-guards.ts`, `observe.ts` and `run-store.ts` still exhibit F1–F5; the Nov 28 changes to `observe.ts` added `capabilities`/`farmPlan`/`lineage` but no terminal status, and no commit updated the stale guard-precedence docs.
