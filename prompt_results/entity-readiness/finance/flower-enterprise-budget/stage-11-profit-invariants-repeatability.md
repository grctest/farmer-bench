# Stage 11 — Profit, invariants and repeatability

**Verdict: Partial — engine durability source-verified; flower economics not verifiable.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Four graded cuts of each crop reconcile | `engine/flower-contract.ts#flowerHarvestReady:130-142`, `#createFlowerCuttingState:162-185`, `engine/crop-completion.ts` cut settlement, `engine/crop-valuation.ts:57-64` remaining cuts | Cut counter, windows and grade state persist; no per-cut cost ledger (FBE-04) | S |
| Cash/receivables/NAV post once | `ledger.ts#postLedgerEntry`, `scoring.ts#computeDetailedNav`, `season/attempt.ts#terminalSettlementPosting` | Balanced postings; both NAV bases; forced basis only posts terminal settlement | S/CA |
| Second season persists | `flowerCutting.cutsThisYear`/`cycleStartYearIndex` persisted; `advanceFlowerQuality` night decay; `assertStateInvariants:175` | Counter and quality survive tick/year boundary | S |
| Profitability | catalog paper gross only (`catalog/economics.ts:61-80` gives 78,000,000¢/ac and 48,600,000¢/ac at published ceilings) | Paper gross is **not** realised margin: no cost stack, no demand cap, no per-cut ledger; no fixed-seed probe run | S |

## Complete trace

- **Public tool → handler → engine**: planting, cut harvest work orders, `hold_flowers`, `sell_direct`/`sell_spot`, `get_inventory`.
- **Scheduler / Night caller**: `tick.ts#runTick`, flower-quality Night decay, finance Night passes.
- **Persistence / invariants**: `assertStateInvariants` hub, `assertLedgerBalanced`, `assertNavBreakdownReconciles`.
- **Observation / alert**: no flower margin observation (FBE-03).
- **Technical support verdict**: **Partially functional** — a real bunch enterprise loop exists through production → grading → channels → ledger → NAV, but the budget instrument itself is missing.
- **Economic viability verdict**: **Not verifiable (source-only)** — no flower-specific fixed-seed season; paper gross is not evidence of realised net margin.
- **Evidence class**: S/CA; R none.
