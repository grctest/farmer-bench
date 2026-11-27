# Stage 3 — Pricing and settlement math (`option position`)

**Stage verdict: Partially functional (source-verified; OP-02, OP-04).**

| Gate | Evidence |
|---|---|
| Engine | `shouldExerciseOption` moneyness test (`options.ts:379-387`), `settleOptionPosition` (`:390-440`), `optionSettlementCashFlowCents` (`:469-487`) ensures expiry pays no premium twice, `optionIntrinsicValueCents` (`:262-279`). |
| Handler | `settle_option` marks to `marketPrice`, derives exercise from moneyness, ignores caller `underlyingPriceCents`/`exercise` and reports them in `ignoredArgs` (`advanced-systems.ts:872-897`), posts balanced `cash`/`marketing`/`margin` legs (`:905-964`). |
| Scheduler/Night | `financial-lifecycle.ts:77-143` auto-settles expired positions at the engine mark with the same cash-flow helper; margin calls at `:155-206`. |
| State/invariants | Positions marked `exercised`/`expired` once; `settledYear`-style guards via status checks. |
| Observation/alert | Settlement result reports `reason`, `cashCents`, `cashDeltaCents`, `marginReleasedCents`, `realizedCents`. |
| Ledger/NAV | Cash/margin legs balanced; no double premium. |
| Symbols | `options.ts#shouldExerciseOption/#settleOptionPosition/#optionSettlementCashFlowCents`; `advanced-systems.ts#settle_option`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Exercise priced from underlying and premium, caller mark ignored | source-verified | `settle_option` uses engine mark and moneyness; caller keys echoed as ignored. |
| No premium paid twice at expiry | source-verified | `optionSettlementCashFlowCents` zeroes `settlementCashDeltaCents` for `reason === 'expired'` (`:474-479`). |
| Ledger premium matches `position.premiumCentsPerUnit` | **source-verified gap** | `open_option` pays `optionPremiumTotalCents(..., standingScore)` (`advanced-systems.ts:753-761`) while `openOptionPosition` stores the premium computed **without** the standing factor (`options.ts:212-218`, no `standingScore` parameter). At any non-neutral score the settlement basis diverges from cash — OP-02. |
| `floorPriceCentsPerUnit` affects payoff | **source-verified absence** | Stored at `options.ts:255-257`; only consumer of that key is `structuredMarketingPayoffCents` for min-price contracts (`:511-524`), not option settlement — OP-04. |

**Findings:** OP-02 (Medium), OP-04 (Low). **Regressions:** positive — at neutral standing, stored premium equals ledger premium; negative — at low standing, both the stored premium and the ledger charge use the same engine-quoted factor.
