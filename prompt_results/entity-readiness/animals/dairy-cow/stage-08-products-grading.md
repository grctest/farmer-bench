# Stage 8 — Products and quality grading (dairy cow, rerun3)

Verified current: Wood-curve yield, Class III/component pricing and persistence of grade/components are live; two SCC tables (DC-02) and literal doc drift (DC-06) remain. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wood curve / RHA | `calibrated-livestock.ts#woodLactationYieldLbPerDay`, `CALIBRATED_DAIRY` | source-verified | pass |
| Class III / component prices | `calibrated-livestock.ts#CALIBRATED_DAIRY` (1750–1950¢/cwt, protein 210¢/lb, fat 245¢/lb) | source-verified | pass |
| SCC bands | `sccPriceAdjustmentCentsPerCwt` vs `milkSccDiscountFactor` | source-verified | DC-02 |
| Grade persistence | `dairy-operations.ts#milkAndBlock` stores grade on lot | source-verified | pass |
| 42¢/lb & 25 units | `animals.json` catalog figures, not settlement literals | source-verified | DC-06 |

## Full trace

- **Tool/action:** `manage_livestock action:collect` (milk) → graded lot → `sell_product`.
- **Handler:** temperature/withdrawal block before grading; components and SCC read from persisted lot.
- **Settlement:** `milkSettlementMultiplier` computes price once; `postLedgerEntry` posts once.
- **Observation:** grade/SCC/tank disclosures in `buildObservation`.

## Findings / now-fixed

- DC-02 (Medium): divergent SCC tables. DC-06 (Low): stale price/unit literals in docs.
- Now-fixed: grade and components are persisted truth; no buyer override.

## Renewal (current source, 2026-11-30)

**Stage 8 — Products and quality grading (dairy cow, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: DC-06/DC-07 are doc drift and an advisory tank-temperature helper, respectively. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
