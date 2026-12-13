# Stage 6 - Pricing and reputation

Verdict: **Fully functional** for state-derived pricing.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `feeCentsPerHive = max(1, round(7750 * bidFactor))` | bidFactor = `0.9 + uniform(seed,'apiary',yearIndex,'pollination-bid',0) * 0.2` | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:158-166` |
| Calibrated consumer | `calibratedPollinationFeeCentsPerHive()` from `CALIBRATED_APIARY` | source-verified: `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` |
| Catalog 5,000 is not the live price | the offer ignores `pollination_fee_cents_per_colony` | source-verified: `registry-apiary-contracts.ts:158-166` |
| Price not caller-supplied | the offer is recomputed in the handler; no fee argument exists | source-verified: `registry-apiary-contracts.ts:331-345` |
| Hive value respected | apiary entry `valueCents` is untouched by the contract; disposal is blocked while reserved | source-verified: `src/farmbench/engine/bees.ts:2035-2060` |
| Standing / channel gate cannot bypass the fee | buyerChannelGate is not consulted on this path; the fee is state-derived | source-verified: `registry-apiary-contracts.ts:158-166` |
| Standing moves | +2 per delivered colony (cap 5) at settlement; complaints reduce neighbour standing | source-verified: `src/farmbench/engine/bees.ts:1916-1945` |
