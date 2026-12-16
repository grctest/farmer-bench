# Stage 9 - When to sell or cull, and price by quality

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`), `manage_livestock action:sell` | source-verified | pass |
| Reachable | `cullQuoteForHerd` / `get_cull_quote` expose a state-derived quote | source-verified | pass |
| Executed | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` marks a layer `spent_hen` at age >= 400 d, condition <= 2 or health < 70, with `monthsLate` capped at 12 | source-verified | pass |
| Effective | Sale gate applies standstill/quarantine/withdrawal/clinical-sickness before head removal (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) | source-verified | pass |
| Observable | `liveHeadSaleGateBlock` publishes the countdown with cause | source-verified | pass |
| Settled | 150c/head spent-hen reference is catalog data; book value removal goes through `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (throws unless removed + remaining == starting) | source-verified (code); price not re-probed | partial |
| Repeatable | A retry cannot resell retired animal ids (`saleGateForHerd` accepts only active tracked ids) | source-verified | pass |

**Verdict.** Partial: cull eligibility is persisted-truth driven and the value write-down is exact; the realized spent-hen price and grade variation were not re-probed.
