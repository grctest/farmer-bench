# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Products | milk (42c/lb reference), beef-calf, cull-cow, manure | source-verified (livestock.json read earlier) |
| Components | `deriveMilkComponents` (fat/protein from days in milk, SCC, mastitis) and `milkGrade` (`src/farmbench/engine/dairy-operations.ts`) | source-verified |
| Settlement table | `milkSettlementMultiplier({fatPct, proteinPct, scc})` is the single calibrated table; `milkSccDiscountFactor` delegates to it | source-verified |
| SCC band detail | `sccDiscountFactor` in `livestock-depth.ts` delegates to `milkSccDiscountFactor` (same table) | source-verified |
| Persisted grade | milk lot carries `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier` (`registry-livestock.ts#collectLivestock`) | source-verified |
| Caller cannot forge | collect computes from herd/tank state; sale reads the lot | source-verified |
| Rejection | >= rejection SCC or positive screen rejects before a lot exists (`milkAndBlock`) | source-verified |

## Findings

### DC-02 - Two SCC tables caveat appears stale (Low)

The prompt records DC-02 (two SCC discount tables) as still open. In current source both public wrappers (`dairy-operations.ts#milkSccDiscountFactor` and `livestock-depth.ts#sccDiscountFactor`) delegate to the single `milkSettlementMultiplier` table. I found no second table. Re-report only if a second table is found elsewhere.

- Fix: none required; update the prompt/notes to record the consolidation.
- Positive regression: the same SCC gives the same discount at collect, sale and depth read.
- Negative regression: a non-numeric SCC is rejected rather than silently discounted.
