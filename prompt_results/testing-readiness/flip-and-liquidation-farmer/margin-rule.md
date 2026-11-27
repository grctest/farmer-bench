# Path 1 — Margin rule

**Verdict: PARTIAL. The zero-profit margin is enforced in an offline exploit suite, not in scoring or the sale tools.**

## Intent

`lat.md/design-decisions.md#Gameability resistance` (lines 59-65) says `MARGIN_RULE_MAX_PROFIT_CENTS` is zero and "risk-carrying bots hold the same zero margin", and that terminal liquidation cannot bank a gain the holding basis would not see. `lat.md/validity.md#Exploits, metamorphic, and counterfactual` (lines 33-35) repeats that no bot may print positive expected profit. `lat.md/validity-evidence.md#Baselines` records that the published reference is unprofitable on all three seeds.

## Reality (source-verified)

- `src/farmbench/validity/exploits.ts:35` — `export const MARGIN_RULE_MAX_PROFIT_CENTS = 0`; `:270` — `RISK_CARRYING_MARGIN_CENTS = 0`; `:330-343` (`buildExploitResult`) sets `marginHeld: profitCents <= allowed`. These are **static arithmetic bots** with hard-coded probe prices (`quantity: 10, buyAskUnitCents: 500, sellBidUnitCents: 495, feeBps: 50, slippageBps: 20` in `src/farmbench/validity/methodology.ts:62-78`).
- `src/farmbench/engine/scoring.ts:968-1010` (`scoreFarmRun`) computes `profitCents = terminal.total - opening.total` and `profitable: profitCents > 0` at `:997-1003`. It has **no clamp, rejection, or flag** for a positive short-window profit. `profitCents > 0` is an ordinary successful score, not a finding in code.
- `src/farmbench/engine/scoring.ts:1402-1418` (`terminalLiquidationBeatsHolding`) is a proof helper comparing liquidation-minus-clawback-minus-accrued against holding. A repository-wide symbol search finds **exactly one occurrence** — its own definition. There is no caller in `src/`.
- `src/farmbench/validity/exploits.ts:471-478` evaluates the `terminal_liquidator` bot from caller-supplied `liquidation` numbers (`forcedLiquidationNavCents - holdingNavCents - accrued - clawback`). It is an arithmetic check on supplied inputs, not a recomputation from a terminal farm state.

## Observed effect

A same-window buy/resell that nets a positive cash delta is **not rejected** by any live guard in the paths inspected. The only price-side brake is the sale cap documented in [quote-authority.md](quote-authority.md), which allows a caller price up to twice the authoritative quote for a non-sample grade. The zero-profit rule therefore holds for the published bot surfaces but is not a systemic terminal-economics guard.

## Classification

| Check | Class |
|---|---|
| Static exploit bots hold zero margin | guarded (offline evidence) |
| Live score rejects a final-window flip profit | unguarded (no such guard exists in `scoreFarmRun`) |
| `terminalLiquidationBeatsHolding` live proof | absent from call graph (stale as a guard) |

**Runtime probe:** not run. **Artifact fact:** the committed reference (`docs/reference/scripted-year-baseline.json:14-45`) has `profitable: false` for seeds 1–3; this was parsed with `json.load`, not replayed.
