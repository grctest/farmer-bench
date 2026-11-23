# Stage 3 — NAV haircut

The persona checks that the equity half is haircut in scoring rather than counted at face value. **This works.** `coopEquityValueCents` is wired directly into the default NAV pricer, so the published 15% illiquidity haircut reaches both holding NAV and the objective score; forced liquidation adds no second coop haircut. The only agentic wrinkle is that one read tool lets a caller override the haircut, and that the NAV basis (state equity) diverges from the balance-sheet basis (ledger `coop_equity`).

## What works

- `coopEquityValueCents` (`src/farmbench/engine/coop.ts:93-104`) validates its inputs and returns `max(0, round(equity*(1-haircut)))`, defaulting to `COOP_EQUITY_HAIRCUT_PCT = 0.15` (`coop.ts:15`). [[lat.md/community-welfare#Cooperatives]]
- The haircut is applied where NAV is computed: `defaultPricers.coopEquity` calls it at `src/farmbench/engine/scoring.ts:86-87`; the raw sum lands at `:361`, the haircut table applies the `coop` bucket at `:416`, and it is summed into NAV at `:432`. `get_coop_status` reports the same figure (`src/farmbench/tools/registry/observe.ts:1233-1237`).
- Forced liquidation deliberately does **not** stack another haircut: `FORCED_LIQUIDATION_HAIRCUTS.coop = 1` (`scoring.ts:497-512`), documented as an auditable no-haircut decision for coop equity (`:490-495`). [[lat.md/scoring#NAV and outcomes]]
- The failure write-down zeroes the NAV input: `writeDownCoopFailure` sets `coop.equityCents = 0` (`src/farmbench/engine/coop-system.ts:209-215`), so `coopEquityValueCents(0)` becomes 0 at the next score. Regression coverage: `tests/unit/tools/wave-c-coop.test.ts:248-253`.

## What is broken or missing for an AI agent

- **`get_coop_equity` can misreport the haircut.** `haircutPct` is read from tool arguments (`src/farmbench/tools/registry/finance.ts:1271-1275`) and echoed back at `:1287`; an agent that passes `haircutPct: 0` sees face value while scoring still applies 15%. `equityCents` is similarly caller-supplied (`:1276-1280`), so the reported `valueCents` can describe a portfolio the farm does not own.
- **`buildObservation` does not show the haircut value at all** (`src/farmbench/engine/observe.ts:512-517,1251-1262`): its coop slice has raw `equityCents` only, so an agent reading observations must call a separate tool to learn that NAV uses a discounted figure.
- **NAV and the balance sheet use different equity sources.** NAV reads `coop.equityCents` (`scoring.ts:87`), while `balanceSheetCents` reads the `coop_equity` ledger asset (`src/farmbench/engine/ledger.ts:271-289`); patronage equity (Stage 2) exists only in the former. A reconciling agent will see two different co-op equity numbers.

## How to fix

- Make `get_coop_equity` state-derived: drop the `equityCents` and `haircutPct` overrides (`finance.ts:1269-1281`) or return an explicit `scoringValueCents` computed with `COOP_EQUITY_HAIRCUT_PCT` alongside any labelled `whatIf` value.
- Add `equityValueCents` and `haircutPct` to the observation coop slice (`observe.ts:512-517,1251-1262`) so the haircut is visible without a second call.
- Reconcile `coop.equityCents` with the `coop_equity` ledger asset through a single posting path (Stage 2 fix) so `balanceSheetCents` and `computeNav` agree.

## Evidence

Source-verified: `coop.ts:15,93-104`; `scoring.ts:86-87,361,416,432,490-512`; `tools/registry/observe.ts:1233-1237`; `tools/registry/finance.ts:1269-1295`; `observe.ts:512-517,1251-1262`; `coop-system.ts:209-215`; `ledger.ts:271-289`; `wave-c-coop.test.ts:248-253`. Probe note: seed-1 no-op run returned `navCents 20052656` but had no co-op seam, so it does not exercise the coop NAV bucket; see folder README.
