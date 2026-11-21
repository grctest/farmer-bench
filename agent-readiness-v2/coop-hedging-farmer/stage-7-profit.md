# Stage 7 — Profit: does any of it post to cash/NAV on seed 1?

**Question:** after a loop of co-op, contracts, hedges, negotiation and reputation, do the advertised economics land in the accounts — or are they notice-only dead ends — and is the strategy profitable?

## Measured cash/NAV effects (fixed seed 1, no provider)

Baseline P1: `cash = 10,000,000¢`, `NAV = 27,486,000¢`, no co-op seam, no market-rhythm seam. Some probes inject a graded inventory lot or mark-to-market price into `run.state` to exercise settlement; those deltas are isolated from nightly fixed costs where noted.

| Action | Cash Δ | NAV Δ | Real? | Evidence |
|---|---:|---:|---|---|
| `join_coop {shares:1}` | −100,000 | −15,000 | Yes — 15% haircut at join | P2; `src/farmbench/engine/coop.ts:15`, `:93`; `src/farmbench/engine/scoring.ts:71` |
| `coop_capital_call {callPct:0.1}` | −10,000 | −1,500 | **Yes, fixed** — equity credited | P2; `src/farmbench/tools/registry/finance.ts:1319` |
| Scheduled call 11,000 settled at Night | −11,000 | −1,650 (plus ordinary night costs) | **Yes, fixed** | P2; `src/farmbench/engine/coop-system.ts:93` |
| `record_coop_failure` + Night | 0 at write-down | equity asset 121,000→0 | **Yes, fixed** | P2; `coop-system.ts:138-161`, `:181` |
| Patronage on eligible sales | +cash share | +equity share × 0.85 | Yes, once on day 365 | `src/farmbench/engine/finance/transfers-night.ts:28-90` |
| Plain forward 40 bu delivered (rep 90) | `settlementCents 20,000` | inventory→cash | **Yes** | P3; `marketing-contracts.ts:674-678`, `:771-793` |
| HTA / basis / min-price delivered | — | — | **Blocked — tick throws before settlement** | P3/P8; `state/invariants.ts:1060` (CH-13) |
| Forward shortfall | penalty posted to marketing | negative | Yes | `marketing-contracts.ts:821-889` |
| `roll_forward_contract` | −carry fee | real contract repricing | Yes | P3; `advanced-systems.ts:834-971` |
| `cancel_forward_contract` | +net buyback or −cost | contract closed | Yes | P3; `advanced-systems.ts:973-1111` |
| `claim_force_majeure` | 0 | 0 | **Crashes next tick** (CH-14) | P8; `advanced-systems.ts:1151-1156` |
| `place_limit_order` | 0 | 0 | Honest notice-only (`fillSimulated:false`) | P3; `markets.ts:773-774` |
| `buy_futures` 100 bu | −3,680 margin | −3,680 (asset) | Yes | P5; `markets.ts:1118-1171` |
| Flat / profitable `close_position` | +margin+P&L | +P&L | Yes | P5 |
| **Losing `close_position` (−6,000)** | cash 0 returned, payable booked | balanced | **Yes, fixed** | P5; `market-system.ts:668-710` |
| Long call premium / ITM exercise | −160 / +600 | −160 / +600 | Yes; self-reported mark ignored | P4; `options.ts:28-49`, `:207-257` |
| Negotiated sale (fair 400) | +20,000 | +20,000 | Yes, fixed | P6; `advanced-systems.ts:441-551` |
| Negotiated sale with inflated fair price | +50,000 on 1 bu | +50,000 | **Yes — mint exploit** (CH-12) | P7; `negotiation.ts:67` |

## Full-loop verdict

**The settlement plumbing is real.** Every fixed v1 money leak or crash that matters to a plain-forward co-op/hedge loop is closed: capital calls credit equity, failure clears the ledger, scheduled calls settle at Night, losing futures closes balance, negotiated sales post cash at their agreed price, and reputation changes forward revenue. A disciplined agent can join a co-op, sign and deliver a forward, collect, open and close futures, exercise an option, negotiate and settle a sale, and see cash/NAV move.

**But the loop is not safe or profitable as a whole:**

1. **Two of the persona's headline hedging actions now kill the run** (CH-13: HTA/basis/min-price contract types are rejected by the invariant; CH-14: force-majeure writes an invalid settled contract). Both throw from `end_phase`/`runTick`, not from a catchable tool boundary.
2. **The negotiation settlement fix is an unbounded money mint** (CH-12): a caller-chosen `fairPriceCents` sets the reservation, so a negotiated price can be thousands of times the engine mark and still settle real cash.
3. **Information timing and orientation remain partial** (CH-8/CH-10): report steps are opt-in, the observation has no co-op/reputation view, no lever advertises the tech tree, and the standard ruleset has no shared-market data.
4. **Opt-in option maintenance is dead** (CH-15): short options have no maintenance margin.
5. **The production base is not reliably profitable, and this needs external data, not a local constant.** Root `README.md:3-9`, `lat.md/validity-evidence.md:11` and `agent-readiness/implementation-status.md:181-184` record that the reference year loses ~$50k on all three fixed seeds after the machinery-NAV exploit was removed, household draw is $3,000/month, and no profitability floor is enforced. A marketing edge cannot be validated on a production base that is itself uncalibrated.
6. **Joining a co-op is immediately NAV-negative by the 15% haircut** and the only reliably positive co-op flow is 0.5% of gross sales once a year; with uncalibrated yields the agent cannot reliably size forward obligations (15¢/unit shortfall adder plus blacklist).

## What "fixed" would look like

On seed 1 with no provider and no state injection:

- an `hta` contract can be signed, priced and delivered and the season still ticks (CH-13);
- a force-majeure claim grants relief with state-backed evidence and leaves a state-valid contract (CH-14);
- a negotiated sale cannot settle above a published multiple of the engine mark (CH-12);
- a capital call, a scheduled call and a failure write-down each keep NAV consistent with the haircut (already true, keep regressions);
- a losing futures close or Night liquidation posts a balanced ledger and the season continues (already true, keep regressions);
- `manage_markets enable` is automatic or advertised, and the observation/profit levers expose co-op, contract, hedge and reputation actions;
- the published scripted/agent loop is profitable on a documented majority of fixed seeds after external agronomic/economic calibration.

The first three conditions are new critical defects introduced by the Wave C fixes; the rest are either already met or remain open for the reasons above. Exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
