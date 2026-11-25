# Stage 3 — NAV haircut

The equity half must enter scoring at a published illiquidity haircut, not at face value. Current source applies the 15% haircut in NAV correctly, but one agent-facing read tool still honours caller-supplied haircut and face values.

## What works

- `COOP_EQUITY_HAIRCUT_PCT = 0.15` (`src/farmbench/engine/coop.ts:15`) is the default of `coopEquityValueCents` (`:93-104`), which returns `max(0, round(equity × (1 − haircut)))` (`:103`).
- The function is the authoritative scoring pricer: `defaultPricers.coopEquity = (state) => coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0)` (`src/farmbench/engine/scoring.ts:146-147`), feeding `sums.coopEquity` (`:404`) and NAV at `:432,469,490-511`. [[lat.md/scoring#NAV and outcomes]]
- `get_coop_status` reports the same haircut and haircut-applied value (`src/farmbench/tools/registry/observe.ts:1232-1237`), so the read used for planning agrees with scoring.
- `join_coop` and `coop_capital_call` credit `coop_equity` (`finance.ts:1236-1241,1327-1332`), making state equity and the ledger asset move together.

## What is broken or missing for an AI agent

- `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1171-1204`) reads `haircutPct` (`:1179-1183`) and `equityCents` (`:1184-1188`) from caller arguments and echoes the caller haircut in `data.haircutPct` (`:1195`). An agent can be told a face-value or arbitrary co-op equity figure that contradicts the benchmark's NAV.
- The same tool shares `action: 'get_coop'` with `get_coop_status` (`observe.ts:1223`), so the two reads are ambiguous to readers and to any action-based router.
- `coopEquityValueCents` is also exported publicly; no invariant ties the tool's reported value to `defaultPricers.coopEquity`, so a divergence would not fail a check.

## How to fix

1. Make `get_coop_equity` state-derived (ignore/echo as `ignoredArgs` any caller `haircutPct`/`equityCents`) or return both an authoritative `scoringValueCents` and a clearly labelled `whatIf` value.
2. Rename one of the two `get_coop` actions.
3. Add an invariant test asserting `get_coop_equity.data.valueCents === defaultPricers.coopEquity(state)`. [[lat.md/tool-domains#Tool domains#Result codes]]

## Evidence

`coop.ts:15,89-104`; `scoring.ts:146-147,404,432,469,490-511`; `finance.ts (tools):1171-1204,1236-1241,1327-1332`; `observe.ts (tools):1222-1237`; `tests/unit/engine/lender-cooperative-label-constraints.test.ts:218-220,237`. Source-verified; probe unavailable. [[lat.md/scoring#NAV and outcomes]]
