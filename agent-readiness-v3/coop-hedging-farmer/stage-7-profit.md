# Stage 7 — Profit: does any of it post to cash/NAV on seed 1?

**Question:** after a loop of co-op, contracts, hedges, negotiation and reputation, do the advertised economics land in the accounts — or are they notice-only dead ends — and is the strategy profitable?

## Measured cash/NAV effects (fixed seed 1, no provider)

Baseline probe A/B: `cash = 10,000,000¢`, `NAV = 26,586,000¢`, no co-op seam, market-rhythm seam auto-seeded, reputation graph present. Probes that inject a graded lot, a reputation score, a `forceMajeure` seam or a `programsState` key do so only to exercise settlement deterministically; those deltas are isolated from nightly fixed costs where noted.

| Action | Cash / ledger effect | NAV effect | Real? | Evidence |
|---|---|---|---|---|
| `join_coop {shares:1}` | cash −100,000; `coop_equity` +100,000 | −15,000 (15% haircut at join) | Yes | Probe B; `src/farmbench/engine/coop.ts:93`, `scoring.ts:84` |
| `coop_capital_call {callPct:0.1}` | cash −10,000; `coop_equity` +10,000 | −1,500 | **Yes, fixed (CH-1)** | Probe B; `finance.ts:1489`, `coop-system.ts:93` |
| Scheduled call 11,000 settled at Night | cash −11,000; equity +11,000 | −1,650 plus ordinary night costs | **Yes, fixed (CH-3)** | Probe B; `coop-system.ts:45` |
| `record_coop_failure` + Night | equity asset 121,000→0; `coop_equity` ledger 121,000→0 | haircut reverses to 0 asset | **Yes, fixed (CH-2)** | Probe B; `coop-system.ts:114-181` |
| Patronage on eligible sales | cash + equity split at 0.5% of gross sales, once day 365 | equity share × 0.85 | Yes, once/year | `src/farmbench/engine/finance/transfers-night.ts:19` |
| Plain forward 40 bu delivered (rep 90) | `settlementCents 20,000` (500¢/bu) | inventory → cash | Yes | Probe-profit; `marketing-contracts.ts` |
| HTA / basis / min-price delivered | priced and tick-safe | real contract state | **Yes, fixed (CH-13)** | Probe C2; `marketing-contracts.ts:368-412` |
| Forward shortfall | penalty to `marketing`, terms softened by reputation | negative | Yes | `marketing-contracts.ts:810-889` |
| `roll_forward_contract` / `cancel_forward_contract` | −carry fee / +net buyback (60¢) | real contract repricing | Yes | Probe C; `advanced-systems.ts:861`, `:1000` |
| `claim_force_majeure` (state evidence) | `settlementCents 0`, delivery booked as full quantity | state-valid, no cash | **Yes, fixed (CH-14); see CH-18** | Probe FM; `advanced-systems.ts:1140` |
| `place_limit_order` | 0 | 0 | Honest notice-only (`fillSimulated:false`) | Probe C; `markets.ts:765` |
| `buy_futures` 100 bu | −3,680 margin | −3,680 asset | Yes | Probe D2; `markets.ts:1185` |
| Flat `close_position` | +3,680 margin returned, `pnl 0` | flat | Yes | Probe D2 |
| Losing `close_position` (−6,000 in v2 P5) | cash 0 returned, excess to payable | balanced | **Yes, fixed (CH-4/CH-5)** | `market-system.ts` settlement helper |
| Long call premium / ITM exercise | −160 / +600 | −160 / +600 | Yes; self-reported mark ignored | Probe D2; `options.ts:28`, `:207` |
| Negotiated sale at engine mark | +23,000 for 50 bu at 460¢ | +23,000 | **Yes, fixed (CH-6)** | Probe E2; `advanced-systems.ts:452` |
| Negotiated sale with inflated caller price/fair | impossible: fair ignored, price ignored, band enforced | no mint | **Yes, fixed (CH-12)** | Probe E2; `negotiation.ts:52-69` |

`assertStateInvariants` and `assertLedgerBalanced` were clean at every checkpoint in probes B, C, C2, D2, E2, FM and profit. The only throw observed was a probe artifact (a hand-injected notice id collided with a generated one); re-running force majeure with a `programsState` inspection key ticked cleanly.

## Full-loop verdict

**The settlement plumbing is real and the v2 critical defects are closed.** An agent can join a co-op, build equity and calls, suffer a write-down, sign and deliver a forward, price HTA/basis/min-price, roll/cancel, open and close futures, exercise an option, negotiate and settle a sale, and see cash/NAV move — all with balanced ledgers and stable ticks. The three v2 NEW Critical defects (CH-12 mint, CH-13 tick crash, CH-14 force-majeure crash) are fixed and verified.

**The loop is not yet profitable or fully discoverable:**

1. **CH-16 (still-open, design):** the scripted 365-day reference loses money on all three fixed seeds — seed 1 `profitCents: -5,634,594`, seed 2 `-5,100,325`, seed 3 `-4,928,778` (`docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence.md#Baselines`). `scripts/check-reference-year.ts` enforces hash/outcome/lot counts but no profitability floor because the shipped economics do not clear one. A marketing edge cannot be validated on an uncalibrated production base; this needs external agronomic/economic data, not a local constant.
2. **Co-op join is immediately NAV-negative by 15%**, and the only reliably positive co-op flow is 0.5% of gross sales once a year; with uncalibrated yields the agent cannot safely size forward obligations against the 15¢/unit shortfall adder and blacklist.
3. **CH-10/CH-17 (discoverability):** `get_shared_market` is empty under `standard`, and coop/hedge levers are absent from the fresh-run four-item opportunity slice (they are present in `get_profit_levers`).
4. **CH-18 (Low):** force-majeure relief books a full-delivery fiction with no cash or reputation effect.

## What "fixed" would look like

On seed 1 with no provider and no state injection:

- an `hta`/`basis`/`min_price` contract can be signed, priced and delivered and the season still ticks (already true — keep regressions);
- a force-majeure claim grants state-backed relief and leaves a state-valid contract (already true, with CH-18 accounting caveat);
- a negotiated sale cannot settle above a published multiple of the engine mark (already true — keep regressions);
- a capital call, scheduled call and failure write-down each keep NAV consistent with the haircut (already true);
- a losing futures close or Night liquidation posts a balanced ledger and the season continues (already true);
- market reports are automatic and observation/profit levers advertise the tech tree on day 1 (mostly true; opportunity slice still needs a baseline relevance);
- the published scripted/agent loop is profitable on a documented majority of fixed seeds after external calibration (not true).

Exact file/symbol fixes are in [findings-and-fixes.md](findings-and-fixes.md).
