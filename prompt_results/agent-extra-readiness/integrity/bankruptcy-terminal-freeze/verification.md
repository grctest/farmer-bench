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
