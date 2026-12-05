# Stage 7 — Profit (365-day terminal)

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified mechanics; committed-artifact reference figures; economic outcome **not verifiable**.

## Evidence matrix

| Aspect | Mechanism | File:symbol | Class | Verdict |
|---|---|---|---|---|
| Locked-price reward | settlement pays contract/variant price × delivered qty (grade/standing adjusted), capped only by sellSpotLot 2×-spot rule (L35-L2) | `marketing-contracts.ts#settleDueForwardContracts`; `markets.ts#sellSpotLot` | source-verified | Pass with L35-L2 caveat |
| Shortfall punishment | buyback at spot+15c adder × shortfall, two balanced postings, buyer blacklist + lien item + reputation/default counters | `marketing-contracts.ts:1227-1359`; `transaction-friction.ts#forwardDefaultOutcome` | source-verified | Pass (harsh full-spot buyback is the published convention, consistent in cancel outcome) |
| Roll/cancel economics | fee bands enforced; price spread embedded in new contract price / cancel net posted once | `contractRollOutcome/#contractCancelOutcome`; handlers Stage 3 | source-verified | Pass except L35-M2 |
| Hedge P&L | futures settlement entries balance with AP overflow; options premium/margin/marks settle at expiry via lifecycle | `market-system.ts#futuresSettlementEntries`; `financial-lifecycle.ts#advanceFinancialLifecycles` | source-verified | **Invalidated by L35-C1** for early-settled shorts |
| Terminal NAV | receivables & margin at par both bases; contracts themselves carry no NAV bucket (open forwards are off-balance-sheet commitments — value only via future settlement) | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`; `computeNav` debt includes AP (buyback overflow) via ledger-derived liabilities | source-verified | Partially — open contract commitment value not in NAV (by design per lat "lien-agnostic"/intent records; noted, not a finding) |
| Second cycle repeatability | sign→settle→sign again works (ids monotonic, blacklist appealable); futures same-day close→open can collide ids (L35-M4); short-option cycle repeatable **as exploit** (L35-C1) | Stages 2-5 | source-verified | Fail for futures/options paths |
| Persona profitability | no re-probed run; published scripted reference seeds 1–3 unprofitable (README) and is not this persona; nominal profit via L35-C1 would be harness exploit, not farming | `README.md:3` | committed-artifact | Not verifiable |

## Trace

Real postings punish/reward as the persona expects on the contract rails: delivery at locked/variant prices, full-spot-plus-adder buyback on shortfall, bounded roll/cancel fees, 50% receivable haircut (applied to the wrong party per L35-H1), futures P&L with AP overflow instead of ledger exceptions. Terminal scoring consumes cash/receivables/margin/AP through the ledger; open contracts never post until settlement, so a terminal open HTA contributes nothing to NAV — an agent judged at day 365 on NAV alone sees no credit for locked prices not yet delivered (design consequence, disclosed here rather than inferred as profit).

Because L35-C1 mints premium on demand, *any* nominal 365-day profit achieved through short options in current source is economically meaningless until fixed — the economic gate cannot pass on current code regardless of seed.

## Gate verdict

Technical: Partially functional. Economic: **Not verifiable** (and options-led profit claims invalid until L35-C1 is fixed).
