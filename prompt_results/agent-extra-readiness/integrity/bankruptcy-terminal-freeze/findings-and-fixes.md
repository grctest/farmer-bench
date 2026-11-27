# Findings and fixes — bankruptcy terminal freeze

Severity: **High** = one path keeps settling or caller overrides outcome on a normal path; **Medium** = agent-invisible freeze or doc/test gap; **Low** = auditability polish. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — bankruptcy reason and blocked-call status are not agent-observable

**Evidence.** `Observation.finance` (`observe.ts:2458-2468`) carries cash/debt/line/NAV only; no `bankrupt`/`reason`/`terminal` field (grep of `observe.ts` finds only the basis comment at `:2463`). `get_credit_status` (`finance.ts:924`) and `get_lender_status` (`:1029`) expose no bankruptcy state. The reason appears only in the `BANKRUPT` rejection envelope (`dispatcher.ts:1143-1153`), so the agent discovers termination by triggering a blocked call.

**Fix.** Add `terminal: {bankrupt: boolean, reason: string|null, basis: 'holding'|'forced', blockedCalls: boolean}` to `Observation` and to both named tools, sourced from `bankruptcyReason(state)` and `isTerminatedCallBlocked`.

## F2 (Low) — stale guard-precedence documentation

**Evidence.** `lat.md/runner-internals.md:29` and `runner/invoke-guards.ts:10-18` describe different direct vs dispatcher guard precedence (direct checks BANKRUPT earlier). `invokeDirectTool` (`runner/scripted.ts:1373-1385`) now delegates to `invokeToolCore`, so both paths use the dispatcher order; the doc is stale.

**Fix.** Update both to state that direct and dispatcher share `invokeToolCore` precedence until/unless a separate path is reintroduced.

## F3 (Low) — persisted snapshot carries no explicit terminal/outcome marker

**Evidence.** `state_snapshot` rows store `state_json/state_hash` only (`migrations.ts:23-30,117-124`); "freeze" is conveyed through derived `navBasis`/score. A reader of the snapshot JSON must recompute `bankruptcyReason`.

**Fix.** Add `outcome`/`terminalReason` to `RunNavSnapshot` and to the persisted score schema so `readRun` can expose them directly.

## F4 (Low) — silent caller-outcome override

**Evidence.** `scoreFarmRun` (`scoring.ts:974-977`) replaces a caller `completed` with `bankrupt` without recording the requested outcome; `run-store.ts:429`, `season/attempt.ts:581`, `runner/personas.ts:456` all pass outcomes that may be overridden.

**Fix.** Include `overriddenOutcome` in the score breakdown when `outcome !== undefined && outcome !== resolvedOutcome`.

## F5 (Low) — name-based read-only allowlist in the terminated guard

**Evidence.** `isTerminatedCallBlocked` (`invoke-guards.ts:27-29`) allows any tool whose name starts with `get_`, independent of `isReadOnlyTool` (`tools/registry-types.ts`). A future paid `get_*` mutation would slip through the freeze.

**Fix.** Combine the prefix check with `isReadOnlyTool(name)`.

## Verified working (not findings)

- `bankruptcyReason` is a single authority used across scoring, dispatcher, observation, snapshots and phase control.
- `scoreFarmRun` overrides a caller-supplied `completed` with `bankrupt` (source + `tests/unit/scoring/nav-basis.test.ts:45-55`).
- Dispatcher blocks all non-`reflect`/`get_` calls after termination, in both invoke paths (both use `invokeToolCore`).
- Snapshot and observation both use forced-liquidation NAV when bankrupt (`facade.ts:375-379`, `observe.ts:2467`).
- `tests/unit/runner/invoke-guards.test.ts:8-15` source-specifies the blocked-call predicate.
