# Verification - bankruptcy terminal freeze

## What was verified

- The single bankruptcy authority and its derived predicates: `bankruptcyReason` (`src/farmbench/engine/scoring.ts:1516`), `isBankrupt` (`:786`).
- Caller-override immunity in `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1034-1037`) and its propagation to `assessNavAcrossStates` (`src/farmbench/engine/state/nav.ts:48-61`).
- Basis consistency across snapshot (`src/farmbench/engine/facade.ts:399-405`), observation (`src/farmbench/engine/observe.ts:3273`) and manifest (`src/farmbench/season/attempt.ts:552-553`).
- Dispatcher blocking path and guard order (`src/farmbench/runner/dispatcher.ts:1196`, `src/farmbench/runner/invoke-guards.ts`).
- Clock/tick freeze (`src/farmbench/engine/facade.ts:340`, `src/farmbench/runner/dispatcher.ts:1394`, `src/farmbench/runner/phase-advance.ts:319`).
- The paid `get_*` gap: `get_advice` `readOnly:false` (`src/farmbench/tools/registry/info-advice.ts:243`) and its cash/ledger/owner-hours writes (`:626-645`, `:681-690`).
- Committed specs: `tests/unit/runner/invoke-guards.test.ts`, `tests/unit/scoring/nav-basis.test.ts`.

## What was not verified

- No fixed-seed 365-day dispatcher run; no `bun test`; no check chain; no model provider; no lat CLI. Runtime is **not re-probed**.
- No claim about the profitability of the seed-42 year.
- Whether every sale/settlement tool outside the ones named is blocked was argued from the single guard, not enumerated tool-by-tool.

## Queries used

- `grep "isTerminatedCallBlocked|BANKRUPT|isBankrupt|bankruptcyReason"` over `src/farmbench` (`*.ts`)
- `grep "availableToolsForSession|get_advice|readOnly.*false"` over `src/farmbench`
- `grep "readOnly: false"` over `src/farmbench/tools/registry` (`*.ts`)
- `grep "bankruptcyReason|scoreFarmRun|FarmOutcome|completed.*outcome"` over `src/farmbench/engine/scoring.ts`
- `grep "terminalSettlementPosting|navBasis|bankrupt"` over `src/farmbench/season` (`*.ts`)

## Evidence summary

| Finding | Severity | Evidence |
| --- | --- | --- |
| F13-1 paid `get_*` bypass | Medium | source-verified |
| F13-2 advertised-vs-guard mismatch | Low | source-verified |
| F13-3 probe not run | Low | caveat |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (no runtime):

- Re-derived directly: the name-prefix guard (`runner/invoke-guards.ts:18-20`), its use in `invokeToolCore` (`runner/dispatcher.ts:1196-1206`), the availability check that follows it (`:1208-1212`), `get_advice`'s `readOnly:false` and its cash/ledger/owner-hours writes (`tools/registry/info-advice.ts:243,626-645,681-690`), `availableTools` returning `[]` when bankrupt (`runner/dispatcher.ts:1612-1615`), the registry's lack of a bankruptcy short-circuit (`tools/registry.ts:747-771`), and the observation/insolvency NAV basis split (`engine/observe.ts:3271-3273`, `tools/registry/finance.ts:1522-1527`).
- Re-confirmed the surrounding freeze claims: `runTick` no-op (`engine/facade.ts:340-342`), phase-cascade break (`runner/dispatcher.ts:1392-1394`), sleep stop (`runner/phase-advance.ts:317-326`), and bankruptcy-authoritative scoring (`engine/scoring.ts:1034-1037`).
- Checked the fix surface: `findTool` exists (`tools/registry.ts:694`); no `registeredReadOnlyToolNames` helper exists; `providers/session.ts:553,1115` treat an empty `availableTools` list as the bankruptcy exit.
- Could not re-verify: the fixed-seed dispatcher behaviour and the paid-advice rejection in a live session - no `bun test`, dispatcher probe, provider or lat CLI authorized. Runtime not re-probed.
- Queries used: `grep isTerminatedCallBlocked`, `grep availableToolsForSession|availableToolsForState|function availableTools`, `grep bankruptcyReason\(`, `grep invokeToolCore`, `grep get_insolvency_status|isReadOnlyTool|readOnlyToolNames`, `grep bankrupt`, plus targeted reads of the files and line ranges listed above.

Evidence summary: 3 findings confirmed (F13-1 Medium, F13-2 Low, F13-3 caveat), all source-verified or committed-artifact; 0 corrected, 0 invalidated, 0 new. No runtime evidence was produced.
