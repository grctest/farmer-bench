# Stage 8 — Profit, invariants and repeatability

**Question.** Reconcile a fixed-seed year for `weed seedbank` through tool costs and the yield/grade preserved, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

**Gate verdict: Partial** (source-verified, not runtime-probed). Invariants hold structurally, costs post once per order, and the yield term exists. No fixed-seed 365-day run was executed, so terminal state and realized economics are **not** established; the chemical-cost-with-no-seedbank-effect defect (WD-01) means a zoned-field chemical program is a pure loss.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Published tool costs | Weeder 800 ¢/ac, hoe 1,400 ¢/ac, herbicide 2,800 ¢/ac; `weedPassChargeCents(tool, acres)` is the single price function used by `weedCompletionCharges`. | `src/farmbench/engine/application-constraints.ts:1619, 1715`; `src/farmbench/engine/agronomy.ts:804` | source-verified |
| Costs post exactly once per order | `weedCompletionCharges` dedupes by ledger tag `weed-pass-order:<id>`; `settleAgronomyCharges` posts `crop_protection` debit / cash credit. | `src/farmbench/engine/agronomy.ts:804, 2419` | source-verified |
| Cost basis is the order's acres | Pass acres come from the work order; no caller-supplied price. | `src/farmbench/engine/agronomy.ts:804–840` | source-verified |
| Yield consequence of seedbank | `soilMemoryYieldFactor` includes `1 − 0.15 * clamp01(weedSeedbank)` and is consumed into `physicalQuality` at the agronomy Night step. | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869` | source-verified |
| State invariants | `assertFieldChemicalState` bounds `weedSeedbank`/`herbicideCarryover` 0..1 and `field.weedResistance`; registered and run on every tick (`runTick`, validate default true). | `src/farmbench/engine/state/invariants.ts:191, 750–790`; `src/farmbench/engine/tick.ts:84–125` | source-verified |
| Ledger/NAV post once | `settleAgronomyCharges` is idempotent per ledger tag; no revenue path references the projection. | `src/farmbench/engine/agronomy.ts:804, 2419` | source-verified |
| Second-season state | State persists across the year boundary (stage 5); mechanical reduction and resistance relief persist; chemical reduction does not on zoned fields (WD-01). | `src/farmbench/engine/agronomy.ts:1606`; `src/farmbench/engine/crop-operations.ts:1847` | source-verified |
| Fixed-seed 365-day terminal state | **Not executed** — no public-dispatcher probe authorized; no `bun test`/check chain. | — | not verifiable |
| Economics reconciliation | Source-derived only; chemical spend on zoned field buys no seedbank reduction, so the cost/yield ledger cannot balance for the chemical branch. No runtime profitability claim. | `src/farmbench/engine/spatial-nutrients-spray-health.ts:777–796`; `src/farmbench/engine/agronomy.ts:804` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `start_work_order`/`activate_work_order` (`weed`) and `spray_field` for spend; `get_field_status` for state. | `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry/field-work.ts` | source-verified |
| Registration / availability | Single entries; both phase-gated appropriately (`M/A/E`). | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | Creates/activates order; completion mutates state. | `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/engine/crop-operations.ts:1721–1868` | source-verified |
| Engine mutation | Seedbank reduction: mechanical works; whole-field chemical works; zoned chemical is a no-op (WD-01). | `src/farmbench/engine/crop-operations.ts:1847, 1236–1258`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:777–796` | source-verified |
| Scheduler / Night caller | Scheduler completes; agronomy Night charges and applies the yield term. | `src/farmbench/engine/agronomy.ts:1869, 2419` | source-verified |
| Persisted state / invariants | Field scalar + ledger line; invariant checked each tick. | `src/farmbench/engine/state/invariants.ts:750–790`; `src/farmbench/engine/tick.ts:84–125` | source-verified |
| Observation / alert | Recomputed from persisted state each read. | `src/farmbench/tools/registry/observability.ts:441` | source-verified |
| Ledger / NAV settlement | `crop_protection` debit / cash credit once per order via dedup tag. | `src/farmbench/engine/agronomy.ts:804, 2419` | source-verified |

## Technical support vs economic viability

- **Technical support — Partial.** The loop (state → decision → work order → completion → persisted state → observation → invariants) is wired for the mechanical path and for whole-field chemical control. On the canonical zoned opening the chemical path is non-functional at the state level (WD-01), cover crops grow the seedbank net (WD-02), and chemical control does not suppress escape (WD-03).
- **Economic viability — not established.** Costs are deterministic and published (800 / 1,400 / 2,800 ¢/ac), charged once; the yield penalty is a real 0–15 % term. But no fixed-seed 365-day run was executed, so no realized profit, no terminal state and no entity profitability claim is made. Source arithmetic shows a zoned chemical program is strictly loss-making for the seedbank (spend with no change), which is a viability defect rather than a claim about maximum profit.

## Defects

- **WD-01 (High)** — chemical spend with no persisted seedbank change on zoned fields.
- **WD-04 (Medium)** — zone-scoped `weed` orders double-apply the reduction.
- **WD-08 (Low)** — quoted labour hours are never billed/scheduled.

## Repeatability notes

- A second mechanical pass is structurally repeatable: the seedbank remains the same scalar, the decision re-evaluates from the new value, and the 21-day freshness window governs `weededRecently`. The forced failure branch (large → mechanical disallowed) is reachable once seedbank > 0.5. No second-season runtime claim is made.
